import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright-core";

const base = new URL(process.env.LOGICLENS_TEST_URL ?? "http://127.0.0.1:8080");
assert(["127.0.0.1", "localhost", "[::1]"].includes(base.hostname), "Run against a local production stack");
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
page.setDefaultTimeout(15000);
page.on("pageerror", error => errors.push(error.message));
page.on("console", message => {
  if (message.type() === "error" && /Content Security Policy/i.test(message.text())) errors.push(message.text());
});
const tab = name => page.getByRole("tab", { name });
const button = name => page.getByRole("button", { name });
const editor = page.getByRole("textbox", { name: "Ladder text" });

try {
  await page.goto(base.href);
  await page.getByRole("link", { name: "Try the demo" }).click();
  await button("View findings").click();
  await page.getByText("MOTOR_OUT is driven by 2 coils", { exact: true }).waitFor();
  await button(/Show .* in the ladder diagram/).first().click();
  await page.getByText(/Power reaches it when/).waitFor();

  await tab("Structured Text").click();
  const download = page.waitForEvent("download");
  await button(".st").click();
  assert.match((await download).suggestedFilename(), /\.st$/);

  await page.goto(new URL("/analyzer?sample=motor", base).href);
  await tab("Simulator").click();
  await button(/^Start_PB/).click();
  await button("One scan").click();
  const motor = page.getByRole("region", { name: "Outputs and internal tags" }).getByText("Motor_Run").locator("..");
  assert.match(await motor.innerText(), /ON/);
  await button(/^Stop_PB/).click();
  await button("One scan").click();
  assert.match(await motor.innerText(), /off/i);

  await page.setViewportSize({ width: 390, height: 844 });
  await tab("Image").click();
  await page.locator('input[type="file"]').first().setInputFiles(fileURLToPath(
    new URL("../../samples/ladder_logic_program_PLC1.webp", import.meta.url),
  ));
  await button(/Recognise ladder logic/).click();
  await page.getByText("3 rungs recognised").waitFor({ timeout: 60000 });
  await button(/Review in editor and analyse/).click();
  await tab("Overview").waitFor();
  assert.match(await editor.inputValue(), /0001: \[XIC\(I:1\/3\),XIC\(B:0\/1\)\]OTE\(O:2\/1\);/);
  assert(await page.locator("main").evaluate(el => el.scrollWidth <= el.clientWidth + 1));

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise(resolve => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }));
    }
    const resources = await Promise.all((await caches.keys()).map(async name => (await caches.open(name)).keys()));
    if (resources.flat().some(request => /^\/(api\/|health)/.test(new URL(request.url).pathname))) {
      throw new Error("Private API data in the offline cache");
    }
  });
  await context.setOffline(true);
  await page.reload();
  await editor.fill("XIC(A)OTE(B);");
  await button("Analyse").click();
  await tab("Overview").waitFor();
  await page.goto(new URL("../standalone/LogicLens.html", import.meta.url).href);
  await page.getByRole("link", { name: "Try the demo" }).click();
  await tab("Findings").waitFor();
  await page.getByRole("navigation", { name: "Main" }).getByText("Docs").click();
  await page.getByRole("link", { name: "Checks" }).click();
  await page.getByRole("heading", { name: "Checks (32)" }).waitFor();
  assert.match(page.url(), /#\/docs/);
  assert.deepEqual(errors, []);
  console.log("Passed desktop, mobile, image recognition, simulation, export, offline reload and standalone checks.");
} finally {
  await browser.close();
}
