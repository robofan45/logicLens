// @vitest-environment jsdom
// Integration tests: the real app (router, pages, engine) in a DOM, with the backend mocked at fetch.
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HEALTH, META, mockFetch, offline, renderAt, setupDom } from "../../helpers/ui";
import { loadHistory } from "../../../src/app/lib/history";

const SAMPLE_PARSE = {
  schema_version: "1.0",
  source: "image",
  platform: "rockwell_slc",
  rungs: [
    { number: 0, text: "XIC(I:1/1)XIC(I:1/2)OTE(B:0/1);", confidence: 93, elements: [{ index: 0, mnemonic: "XIC", bbox: [10, 10, 30, 30], confidence: 90 }] },
    { number: 1, text: "[XIC(I:1/3),XIC(B:0/1)]OTE(O:2/1);", confidence: 91 },
    { number: 2, text: "XIO(I:1/1)XIO(I:1/2)XIO(I:1/3)OTE(O:2/2);", confidence: 90 },
  ],
  detections: [],
  image: { width: 892, height: 508, quality: { overall: 100, blur: 100, contrast: 100 } },
  warnings: [],
  engine: { name: "yolo-onnx", version: "2.0.0" },
  timing_ms: { total: 512 },
};

beforeEach(() => setupDom());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const editor = () => screen.getByRole("textbox", { name: "Ladder text" }) as HTMLTextAreaElement;

async function analysed() {
  // the sample auto-runs; wait until the results tablist exists
  return screen.findByRole("tablist", { name: "Results" }, { timeout: 5000 });
}

describe("analyzer", () => {
  it("starts personal analyses empty and hides stale work after edits", async () => {
    offline();
    const view = renderAt("/analyzer");
    expect(editor().value).toBe("");
    expect(screen.getByRole("button", { name: "Analyse" }).hasAttribute("disabled")).toBe(true);
    await act(() => view.router.navigate("/analyzer?sample=faulty-demo"));
    await analysed();
    expect(editor().value).toContain("MOTOR_OUT");
    await userEvent.click(screen.getByRole("button", { name: "View findings" }));
    expect(screen.getByRole("tab", { name: /Findings/ }).getAttribute("aria-selected")).toBe("true");
    fireEvent.change(editor(), { target: { value: "XIC(A)OTE(B);" } });
    expect(screen.queryByRole("tablist", { name: "Results" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Report/ })).toBeNull();
    await act(() => view.router.navigate("/analyzer?sample=conveyor"));
    await analysed();
    expect(editor().value).toContain("Start_Delay");
  });

  it("prevents partial parses from dropping lines in corrections and exports", async () => {
    offline();
    renderAt("/analyzer");
    const program = "XIC(A)OTE(B);\nBAD(X);\nXIC(C)OTE(B);";
    fireEvent.change(editor(), { target: { value: program } });
    await userEvent.click(screen.getByRole("button", { name: "Analyse" }));
    const tabs = await analysed();
    expect(screen.getByRole("alert").textContent).toMatch(/left out/);
    for (const name of ["Corrections", "Structured Text", "Simulator", "AI explain"]) {
      expect(within(tabs).getByRole("tab", { name }).hasAttribute("disabled")).toBe(true);
    }
    expect(editor().value).toBe(program);
    expect(screen.queryByRole("button", { name: /JSON/ })).toBeNull();
  });

  it("keeps partial programs editable without reporting a grade in results or history", async () => {
    offline();
    const view = renderAt("/analyzer?sample=faulty-demo");
    await analysed();
    const text = "XIC(Power)OTE(Lamp);\nBAD(Fault);\nXIC(Auto)OTE(Motor);";
    fireEvent.change(editor(), { target: { value: text } });
    await userEvent.click(screen.getByRole("button", { name: "Analyse" }));
    await analysed();
    expect(screen.getByText("Incomplete analysis")).toBeTruthy();
    expect(screen.queryByText(/Risk score|Healthy|Checklist \(19|findings, risk/)).toBeNull();
    expect(loadHistory()[0]).toMatchObject({ text, name: "My program", grade: "Incomplete", riskScore: null });
    await act(() => view.router.navigate("/history"));
    expect(screen.getByText("Incomplete")).toBeTruthy();
    expect(screen.queryByText("Healthy")).toBeNull();
    await userEvent.click(screen.getByRole("link", { name: "My program" }));
    await analysed();
    expect(editor().value).toBe(text);
    fireEvent.change(editor(), { target: { value: text.replace("BAD(Fault);", "XIC(Fault)OTE(Alarm);") } });
    await userEvent.click(screen.getByRole("button", { name: "Analyse" }));
    await analysed();
    expect(screen.getByText("Risk score")).toBeTruthy();
    expect(loadHistory()[0].riskScore).toEqual(expect.any(Number));
  });

  it("keeps prototype-named field inputs released until actuated", async () => {
    offline();
    renderAt("/analyzer");
    fireEvent.change(editor(), { target: { value: "XIC(constructor)OTE(Lamp);" } });
    await userEvent.click(screen.getByRole("button", { name: "Analyse" }));
    const tabs = await analysed();
    await userEvent.click(within(tabs).getByRole("tab", { name: /Simulator/ }));
    const input = screen.getByRole("button", { name: /^constructor/ });
    expect(input.getAttribute("aria-pressed")).toBe("false");
    await userEvent.click(input);
    expect(input.getAttribute("aria-pressed")).toBe("true");
  });

  it("runs the faulty demo end to end and shows real findings", async () => {
    offline();
    renderAt("/analyzer?sample=faulty-demo");
    const tabs = await analysed();
    expect(screen.getByText(/Risk score/i)).toBeTruthy();
    await userEvent.click(within(tabs).getByRole("tab", { name: /Findings/ }));
    expect(await screen.findByText("MOTOR_OUT is driven by 2 coils")).toBeTruthy();
    expect(screen.getByText(/Emergency stop handled in standard PLC logic/)).toBeTruthy();
    // the history got the run
    expect(JSON.parse(localStorage.getItem("logiclens.history.v1")!)).toHaveLength(1);
  });

  it("locates a finding in the diagram", async () => {
    offline();
    renderAt("/analyzer?sample=faulty-demo");
    const tabs = await analysed();
    await userEvent.click(within(tabs).getByRole("tab", { name: /Findings/ }));
    await userEvent.click(screen.getAllByRole("button", { name: /Show ".*" in the ladder diagram/ })[0]);
    expect(within(tabs).getByRole("tab", { name: "Diagram" }).getAttribute("aria-selected")).toBe("true");
    expect(await screen.findByText(/Power reaches it when/)).toBeTruthy();
  });

  it("shows parse errors with line and column while typing", async () => {
    offline();
    renderAt("/analyzer");
    const box = editor();
    fireEvent.change(box, { target: { value: "XIC(A)OTE(B);\nFOO(X)OTE(Y);" } });
    expect(await screen.findByText(/Line 2, col 1: unknown instruction 'FOO'/)).toBeTruthy();
  });

  it("renders hostile tag names as text, never as markup", async () => {
    offline();
    renderAt("/analyzer");
    const box = editor();
    fireEvent.change(box, { target: { value: 'XIC("<img src=x onerror=alert(1)>")OTE(Out);' } });
    await userEvent.click(screen.getByRole("button", { name: "Analyse" }));
    const tabs = await analysed();
    await userEvent.click(within(tabs).getByRole("tab", { name: /Signal trace/ }));
    expect(document.querySelector('img[src="x"]')).toBeNull();
    expect(screen.getAllByText(/<img src=x onerror=alert\(1\)>/).length).toBeGreaterThan(0);
  });

  it("requires explicit selection, rejects conflicting changes and re-analyses the chosen correction", async () => {
    offline();
    renderAt("/analyzer");
    fireEvent.change(editor(), { target: { value: "XIC(Start_PB)XIO(Stop_PB)OTE(Motor);\nXIC(Remote)OTE(Motor);" } });
    await userEvent.click(screen.getByRole("button", { name: "Analyse" }));
    const tabs = await analysed();
    await userEvent.click(within(tabs).getByRole("tab", { name: /Corrections/ }));
    const apply = await screen.findByRole("button", { name: /Load corrected program into the editor/ });
    expect(apply.hasAttribute("disabled")).toBe(true);
    await userEvent.click(screen.getByRole("checkbox", { name: /DUPLICATE_OUTPUT/ }));
    const swap = screen.getByRole("checkbox", { name: /STOP_EXAMINED_WITH_XIO/ });
    await userEvent.click(swap);
    expect(screen.getByText(/corrections overlap/)).toBeTruthy();
    expect(apply.hasAttribute("disabled")).toBe(true);
    await userEvent.click(swap);
    expect(apply.hasAttribute("disabled")).toBe(false);
    await userEvent.click(apply);
    await waitFor(() => expect((editor()).value).toMatch(/\[/));
    await userEvent.click(within(await analysed()).getByRole("tab", { name: /Findings/ }));
    expect(screen.queryByText(/is driven by 2 coils/)).toBeNull();
  });

  it("simulates a seal-in: start latches the motor, the NC stop drops it", async () => {
    offline();
    renderAt("/analyzer?sample=motor");
    const tabs = await analysed();
    await userEvent.click(within(tabs).getByRole("tab", { name: /Simulator/ }));
    const scan = () => userEvent.click(screen.getByRole("button", { name: /One scan/ }));
    const motor = () => within(screen.getByRole("region", { name: "Outputs and internal tags" })).getByText("Motor_Run").parentElement!;
    await scan();
    expect(motor().textContent).toMatch(/off/);
    const start = screen.getByRole("button", { name: /^Start_PB/ });
    await userEvent.click(start); // actuate
    await scan();
    await userEvent.click(start); // release
    await scan();
    expect(motor().textContent).toMatch(/ON/);
    const stop = screen.getByRole("button", { name: /^Stop_PB/ });
    await userEvent.click(stop); // press the NC stop: bit goes to 0
    await scan();
    expect(motor().textContent).toMatch(/off/);
  });

  it("explains why AI is unavailable instead of failing", async () => {
    offline();
    renderAt("/analyzer?sample=motor");
    const tabs = await analysed();
    await userEvent.click(within(tabs).getByRole("tab", { name: /AI explain/ }));
    expect(await screen.findByText(/AI explanations are not available right now/)).toBeTruthy();
  });

  it("keyboard: arrow keys move between result tabs", async () => {
    offline();
    renderAt("/analyzer?sample=motor");
    const tabs = await analysed();
    const overview = within(tabs).getByRole("tab", { name: /Overview/ });
    overview.focus();
    fireEvent.keyDown(overview, { key: "ArrowRight" });
    expect(within(tabs).getByRole("tab", { name: "Diagram" }).getAttribute("aria-selected")).toBe("true");
  });
});

describe("image recognition", () => {
  const file = () => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "plc.png", { type: "image/png" });

  it("requires a valid server key before enabling a protected image upload", async () => {
    mockFetch({
      "/health": { body: { ...HEALTH, auth: "api_key" } },
      "/api/meta": (options) => (options?.headers as Record<string, string>)["X-API-Key"] === "test-key-for-api"
        ? { body: META } : { status: 401, body: {} },
    });
    renderAt("/analyzer?input=image");
    await screen.findByText(/Enter a valid server API key/);
    await userEvent.upload(document.querySelector('input[type="file"]') as HTMLInputElement, file());
    const recognise = await screen.findByRole("button", { name: /Recognise ladder logic/ });
    expect(recognise.hasAttribute("disabled")).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Analysis settings" }));
    fireEvent.change(screen.getByLabelText(/Server API key/), { target: { value: "test-key-for-api" } });
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(recognise.hasAttribute("disabled")).toBe(false));
  });

  it("uploads, shows the recognised rungs, and analyses them after review", async () => {
    const { calls } = mockFetch({
      "/health": { body: HEALTH },
      "/api/meta": { body: META },
      "/api/analyze/parse": { body: SAMPLE_PARSE },
    });
    renderAt("/analyzer");
    await userEvent.click(screen.getByRole("tab", { name: "Image" }));
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await userEvent.upload(input, file());
    await userEvent.click(await screen.findByRole("button", { name: /Recognise ladder logic/ }));
    expect(await screen.findByText(/3 rungs recognised/)).toBeTruthy();
    const parseCall = calls.find((c) => c.url.endsWith("/api/analyze/parse"))!;
    expect(parseCall.init?.body).toBeInstanceOf(FormData);
    await userEvent.click(screen.getByRole("button", { name: /Review in editor and analyse/ }));
    await analysed();
    expect((editor()).value).toContain("0001: [XIC(I:1/3),XIC(B:0/1)]OTE(O:2/1);");
    // The results, the ST program name and the history entry are named after the image,
    // not after the example that was in the editor before.
    expect(screen.getByText(/· Image: plc\.png/)).toBeTruthy();
    expect(screen.queryByText(/· Demo: motor/)).toBeNull();
    await waitFor(() => expect(loadHistory()[0]?.name).toBe("Image: plc.png"));
    await userEvent.click(screen.getByRole("tab", { name: /^Structured Text/ }));
    expect(await screen.findByText(/PROGRAM Image_plc_png/)).toBeTruthy();
  });

  it("cannot analyse the old program or re-upload a previous image after an invalid selection", async () => {
    mockFetch({ "/health": { body: HEALTH }, "/api/meta": { body: META } });
    renderAt("/analyzer?sample=motor");
    await analysed();
    await userEvent.click(screen.getByRole("tab", { name: "Image" }));
    expect(screen.queryByRole("button", { name: "Analyse" })).toBeNull();
    expect(screen.queryByRole("tablist", { name: "Results" })).toBeNull();
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await userEvent.upload(input, file());
    expect(await screen.findByRole("button", { name: /Recognise ladder logic/ })).toBeTruthy();
    fireEvent.change(input, { target: { files: [new File(["bad"], "x.txt", { type: "text/plain" })] } });
    expect(screen.queryByRole("button", { name: /Recognise ladder logic/ })).toBeNull();
    expect(screen.getByRole("alert").textContent).toMatch(/PNG/);
  });

  it("warns loudly when the server runs the stub engine", async () => {
    mockFetch({
      "/health": { body: HEALTH },
      "/api/meta": { body: META },
      "/api/analyze/parse": { body: { ...SAMPLE_PARSE, engine: { name: "stub" } } },
    });
    renderAt("/analyzer");
    await userEvent.click(screen.getByRole("tab", { name: "Image" }));
    await userEvent.upload(document.querySelector('input[type="file"]') as HTMLInputElement, file());
    await userEvent.click(await screen.findByRole("button", { name: /Recognise ladder logic/ }));
    expect(await screen.findByText(/fixed demo program, not a reading of your image/)).toBeTruthy();
  });

  it("rejects non-image files before uploading", async () => {
    const { calls } = mockFetch({ "/health": { body: HEALTH }, "/api/meta": { body: META } });
    renderAt("/analyzer");
    await userEvent.click(screen.getByRole("tab", { name: "Image" }));
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(["<svg/>"], "x.svg", { type: "image/svg+xml" })] } });
    expect(await screen.findByText(/Use a PNG, JPEG or WEBP image/)).toBeTruthy();
    expect(calls.some((c) => c.url.includes("/api/analyze/parse"))).toBe(false);
  });

  it("explains an offline server and keeps text analysis available", async () => {
    offline();
    renderAt("/analyzer");
    await userEvent.click(screen.getByRole("tab", { name: "Image" }));
    expect(await screen.findByText(/server is not reachable/)).toBeTruthy();
  });

  it("maps server errors to friendly messages", async () => {
    mockFetch({
      "/health": { body: HEALTH },
      "/api/meta": { body: META },
      "/api/analyze/parse": { status: 422, body: { error: { code: "E_BAD_IMAGE", message: "decompression bomb", request_id: "x" } } },
    });
    renderAt("/analyzer");
    await userEvent.click(screen.getByRole("tab", { name: "Image" }));
    await userEvent.upload(document.querySelector('input[type="file"]') as HTMLInputElement, file());
    await userEvent.click(await screen.findByRole("button", { name: /Recognise ladder logic/ }));
    expect(await screen.findByText(/could not be decoded/)).toBeTruthy();
  });
});

describe("history and navigation", () => {
  it("lists saved analyses, reopens one and deletes it", async () => {
    offline();
    const view = renderAt("/analyzer?sample=conveyor");
    await analysed();
    await act(() => view.router.navigate("/history"));
    const link = await screen.findByRole("link", { name: /Conveyor with start warning/ });
    const before = loadHistory();
    await userEvent.click(link);
    await analysed();
    expect(loadHistory()).toEqual(before);
    expect((editor()).value).toContain("Start_Delay");
    await act(() => view.router.navigate("/history"));
    await userEvent.click(await screen.findByRole("button", { name: /Delete Conveyor/ }));
    expect(await screen.findByText(/No analyses yet/)).toBeTruthy();
  });

  it("does not pretend a failed history deletion succeeded", async () => {
    offline();
    const view = renderAt("/analyzer?sample=motor");
    await analysed();
    await act(() => view.router.navigate("/history"));
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => { throw new Error("Storage disabled"); });
    await userEvent.click(screen.getByRole("button", { name: "Clear all" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("alert").textContent).toMatch(/Could not delete history/);
    expect(screen.getByRole("link", { name: /Motor starter/ })).toBeTruthy();
  });

  it("shows an empty history when storage is corrupted", async () => {
    offline();
    localStorage.setItem("logiclens.history.v1", "]]]not json");
    renderAt("/history");
    expect(await screen.findByText(/No analyses yet/)).toBeTruthy();
  });

  it("renders home, docs and a 404 page", async () => {
    offline();
    const view = renderAt("/");
    expect(await screen.findByRole("heading", { level: 1, name: /Find the fault/ })).toBeTruthy();
    await act(() => view.router.navigate("/docs"));
    expect(await screen.findByRole("heading", { name: /Checks \(32\)/ })).toBeTruthy();
    await act(() => view.router.navigate("/nope"));
    expect(await screen.findByText(/Page not found/)).toBeTruthy();
  });
});

describe("AI explain (backend with an LLM)", () => {
  const llmMeta = { ...META, llm: { enabled: true, models: { explain: "claude-sonnet-5-5" } } };

  it("sends program + findings, renders the answer as plain text, and chats", async () => {
    const { calls } = mockFetch({
      "/health": { body: HEALTH },
      "/api/meta": { body: llmMeta },
      "/api/analyze/explain": {
        body: {
          summary: "Motor seal-in circuit. <img src=y onerror=alert(2)>",
          rung_explanations: [{ rung: 0, text: "Start latches the motor." }],
          ai_findings: [{ severity: "medium", title: "Consider a run-feedback contact", rungs: [0], description: "Use the contactor aux.", recommendation: "Add XIC(Run_FB)." }],
          model: "claude-sonnet-5-5",
          disclaimer: "Advisory only.",
        },
      },
      "/api/chat": { body: { answer: "Stop_PB opens the rung.", model: "claude-sonnet-5-5", disclaimer: "Advisory only." } },
    });
    renderAt("/analyzer?sample=motor");
    const tabs = await analysed();
    await userEvent.click(within(tabs).getByRole("tab", { name: /AI explain/ }));
    await userEvent.click(await screen.findByRole("button", { name: /Explain this program/ }));
    expect(await screen.findByText(/Consider a run-feedback contact/)).toBeTruthy();
    expect(document.querySelector('img[src="y"]')).toBeNull();
    const body = JSON.parse(String(calls.find((c) => c.url.endsWith("/api/analyze/explain"))!.init!.body));
    expect(body.program_text).toContain("OTE(Motor_Run)");
    expect(body.platform).toBe("rockwell_logix");
    expect(Array.isArray(body.findings)).toBe(true);
    await userEvent.type(screen.getByRole("textbox", { name: "Question about the program" }), "What stops the motor?");
    await userEvent.click(screen.getByRole("button", { name: "Send question" }));
    expect(await screen.findByText("Stop_PB opens the rung.")).toBeTruthy();
  });

  it("surfaces LLM errors without breaking the page", async () => {
    mockFetch({
      "/health": { body: HEALTH },
      "/api/meta": { body: llmMeta },
      // Retry-After beyond the client's wait cap: surfaced at once instead of retried
      "/api/analyze/explain": { status: 503, body: { error: { code: "E_BUSY", message: "busy", request_id: "r" } }, headers: { "Retry-After": "30" } },
    });
    renderAt("/analyzer?sample=motor");
    const tabs = await analysed();
    await userEvent.click(within(tabs).getByRole("tab", { name: /AI explain/ }));
    await userEvent.click(await screen.findByRole("button", { name: /Explain this program/ }));
    expect(await screen.findByText(/The server is busy/)).toBeTruthy();
  });
});

describe("exports", () => {
  it("shows Structured Text and downloads .st, .md and .json files", async () => {
    offline();
    const created: Blob[] = [];
    URL.createObjectURL = ((b: Blob) => { created.push(b); return "blob:x"; }) as typeof URL.createObjectURL;
    const clicks = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    renderAt("/analyzer?sample=conveyor");
    const tabs = await analysed();
    await userEvent.click(within(tabs).getByRole("tab", { name: /Structured Text/ }));
    expect(screen.getByLabelText("Generated Structured Text").textContent).toMatch(/PROGRAM/);
    await userEvent.click(screen.getByRole("button", { name: ".st" }));
    await userEvent.click(screen.getByRole("button", { name: /Report \(\.md\)/ }));
    await userEvent.click(screen.getByRole("button", { name: /JSON/ }));
    expect(clicks).toHaveBeenCalledTimes(3);
    const readBlob = (b: Blob) => new Promise<string>((resolve) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.readAsText(b); });
    const json = JSON.parse(await readBlob(created[2]));
    expect(json.tool).toBe("LogicLens");
    expect(json.findings).toBeInstanceOf(Array);
    expect(await readBlob(created[1])).toMatch(/^# LogicLens analysis/);
  });
});
