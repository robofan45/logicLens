<div align="center">

<img src="web/public/icon.svg" width="84" alt="LogicLens logo">

# LogicLens

**Camera-to-correction for PLC ladder logic.**

Paste rungs or drop a screenshot. LogicLens flags potential faults, explains them, proposes changes,
exports draft IEC 61131-3 Structured Text and simulates the scan.

[![LogicLens checks](https://github.com/robofan45/logicLens/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/robofan45/logicLens/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![FastAPI](https://img.shields.io/badge/FastAPI-0.162-009688?logo=fastapi&logoColor=white)
![ONNX Runtime](https://img.shields.io/badge/ONNX_Runtime-1.29-005CED?logo=onnx&logoColor=white)
![YOLOv8](https://img.shields.io/badge/detector-YOLOv8n-111F68)
![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue)

[App tour](#app-tour) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Architecture](#architecture) · [Results](#measured-results) · [Testing](#how-its-tested)

<img src="docs/images/hero.png" alt="LogicLens analyzer: a ladder program on the left; risk score 85 of 100, program statistics and the review checklist on the right" width="100%">

</div>

## Why

Ladder logic still runs most machines, and it is usually reviewed by eye. Programs often reach
the person reviewing them as screenshots or printouts, not as project files. The same few mistakes
cause real downtime: a coil written in two places, a normally-closed stop button examined with the
wrong contact, an alarm latched and never cleared, an emergency stop handled in standard logic.

LogicLens automates that first review:

- **Reads screenshots and photos.** A YOLOv8 detector and OCR (or Claude vision) turn an image into ladder text. You review it before anything is analysed, and `?` marks anything that could not be read.
- **Finds faults.** 32 checks, mapped to a 19-item review checklist, give one risk score.
- **Explains every finding.** Each one shows the rule, the rungs involved, why it matters, how to fix it and the relevant standard.
- **Traces signals.** For every output it shows which inputs drive it.
- **Proposes corrections** as patches you can review and apply.
- **Exports draft Structured Text** (IEC 61131-3). Tests compare a subset of generated instructions with the simulator.
- **Simulates the scan** with normally-open (NO) and normally-closed (NC) field wiring, so you can watch power flow rung by rung.
- **Runs in your browser** and works offline. Images are processed in memory and never stored. Claude explanations are optional.

## App tour

Click any screenshot to see it full size. The tables explain the numbered callouts.
Home, Analyzer and Corrections show the current release. The other screenshots show an earlier v2 build.

[1 Home](#1-home-page) · [2 Analyzer](#2-analyzer-paste-a-program-and-analyse) · [3 Findings](#3-findings) ·
[4 Diagram](#4-ladder-diagram) · [5 Signal trace](#5-signal-trace) · [6 Corrections](#6-corrections) ·
[7 Structured Text](#7-structured-text) · [8 Simulator](#8-simulator) ·
[9 Recognise a screenshot](#9-screenshot-recognition-step-1-recognise) ·
[10 Analyse it](#10-screenshot-recognition-step-2-analyse) · [11 History](#11-history)

### 1. Home page

The landing page. One click loads a faulty demo program and analyses it.

![LogicLens home page with numbered callouts](docs/images/tour-01-home.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Logo and version | LogicLens, version 2. Shown on every page. |
| 2 | Main menu | **Home**; **Analyzer**, the workbench; **History**, past analyses kept in your browser; **Docs**, the ladder text format and the list of checks. |
| 3 | Headline and summary | What LogicLens does: reads ladder logic from a screenshot or text, checks it against 32 rules and heuristics, traces every output, proposes corrections, exports Structured Text and simulates the scan. |
| 4 | Start buttons | **Analyse your own** opens an empty editor. **Try the demo** analyses an example with common faults. |
| 5 | Example diagram | Rungs 0 and 4 both write to `MOTOR_OUT`. Open the finding to see why this matters. |
| 6 | Example programs | Load a working circuit to trace signals and try the simulator. |
| 7 | Server status | Green means the recognition server is reachable. "vision on" means screenshot recognition is ready. "AI off" means no Claude key is configured. Text analysis works even without a server. |

### 2. Analyzer: paste a program and analyse

The demo program after **Analyse**. Input is on the left and results are on the right. This is the
**Overview** tab.

![LogicLens analyzer showing the overview of an analysed program](docs/images/tour-02-analyzer.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Input type | **Ladder text** to paste a program, **Image** to recognise a screenshot (steps 9 and 10). |
| 2 | Load an example | Six built-in programs, from this faulty demo to a bottle-filling line. |
| 3 | Ladder text editor | One rung per line, `//` for comments, `[ , ]` for parallel branches. Syntax mistakes are reported as you type. |
| 4 | Platform and Analyse | The notation: Rockwell, Siemens, Schneider, Mitsubishi, Omron or generic IEC. **Analyse**, or Ctrl+Enter, runs everything. |
| 5 | Pipeline | Each stage with its time: recognise image (skipped for text), parse, trace, checks, corrections, Structured Text. The whole analysis takes milliseconds and runs in the browser. |
| 6 | Result tabs | Overview, Diagram, Signal trace, Findings (10), Corrections, Structured Text, Simulator, AI explain. |
| 7 | Export | Downloads a Markdown report or the full analysis as JSON. |
| 8 | Risk score | 0 to 100, combining all findings weighted by severity. Here it is 85, Critical: 1 critical, 2 high and 7 medium findings. |
| 9 | Program statistics | Rungs, instructions, tags, inputs, outputs, timers, counters and parse errors. |
| 10 | Advisory note | Rules inspect the parsed logic. Heuristics can depend on tag names. A qualified engineer must verify any change. |
| 11 | Review checklist | The 19-item review checklist. Each item is marked found, not found or not applicable. Some items need safety context that a program alone cannot give. |
| 12 | Analysis settings | Optional context for the AI, an API key if the server requires one, and a button that checks the server again. |
| 13 | Server status | As on the home page. |

### 3. Findings

Every problem found, most severe first.

![LogicLens findings list with numbered callouts](docs/images/tour-03-findings.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Findings tab | The badge counts the findings (10). |
| 2 | Severity filter | Shows all findings, or only the critical, high, medium or low ones. |
| 3 | Basis filter | Rules and heuristics, deterministic rules only, or heuristics only. |
| 4 | Severity and title | **CRITICAL**: MOTOR_OUT is driven by 2 coils. |
| 5 | Rule details | Rule ID (`DUPLICATE_OUTPUT`), whether it is a deterministic rule or a heuristic, the confidence, and the rungs involved (0 and 4). |
| 6 | Tags involved | The tag this finding is about. |
| 7 | Explanation | Rung 4 overwrites the value written by rung 0. Intervening rungs can read the earlier value. |
| 8 | How to fix it | The recommended change. |
| 9 | Standard | The standard behind the check, IEC 61131-3 here. |
| 10 | Show | Jumps to the flagged instructions in the ladder diagram. |
| 11 | A heuristic finding | `ESTOP_IN_STANDARD_LOGIC` is a heuristic with 70 % confidence. It relies on the tag name E_STOP, and the finding says so. |

### 4. Ladder diagram

The program redrawn as a ladder diagram, with the findings marked on it.

![LogicLens ladder diagram with flagged instructions](docs/images/tour-04-diagram.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Legend | A dashed outline marks an instruction named in a finding, and its colour shows the severity. Click any instruction for its details. |
| 2 | Rung number | Rung 0000, numbered as in the PLC software. |
| 3 | Rung comment | The `//` comment written above the rung. |
| 4 | Seal-in branch | START_PB in parallel with MOTOR_OUT keeps the motor running after Start is released. |
| 5 | Flagged contact (medium) | [XIO](https://www.rockwellautomation.com/en-no/docs/studio-5000-logix-designer/39-00/contents-ditamap/instruction-set/bit-instructions1/examine-if-open--xio-1.html) tests whether `STOP_PB` is clear. Check the field wiring and signal mapping before changing the logic. |
| 6 | Flagged coil (critical) | MOTOR_OUT is written here and again in rung 4: the duplicate coil. |
| 7 | Timer block | TON DELAY_TMR with preset `?`. The preset was unreadable on the printout, so it is flagged instead of guessed. |

### 5. Signal trace

For every output, the condition that drives it, written as logic.

![LogicLens signal trace showing what drives each output](docs/images/tour-05-signal-trace.png)

| # | What you see | What it means |
|---|---|---|
| 1 | What drives each output | Each rung's condition, read the way the PLC scans it: series contacts are AND, parallel branches are OR. |
| 2 | Rung 0 | MOTOR_OUT = (START_PB OR MOTOR_OUT) AND NOT STOP_PB: the start/stop circuit with its seal-in. |
| 3 | Rung 4 | MOTOR_OUT is driven again, by REMOTE_START alone. This is the second writer behind the duplicate-coil finding. |
| 4 | Rung 7 | AUTO_MODE AND NOT AUTO_MODE can never be true, so AUTO_LAMP can never light. This is the dead-rung finding. |
| 5 | Cross-reference | Further down: every tag, with the rungs that read and write it, and a filter. |

### 6. Corrections

Suggested fixes as patches you can review, select and load into the editor.

![LogicLens correction patches with before and after](docs/images/tour-06-corrections.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Select | Tick the patches you want to apply. |
| 2 | What the patch does | Merges the two MOTOR_OUT coils into one rung, with their conditions as parallel branches. |
| 3 | Structural change | All patches start unchecked. Verify scan order and intended behaviour before selecting one. |
| 4 | Before | The rungs as they are now. |
| 5 | After | The rungs after the fix. |
| 6 | How to verify | Steps to test the change before it reaches a PLC. |
| 7 | Needs your confirmation | Verify the stop input and the intended signal polarity. |
| 8 | `?` placeholder | The reset condition for HORN is unknown. You fill in the reset or acknowledge signal. |

Below the list, **Load corrected program into the editor** applies the selected patches and analyses
the result again.

### 7. Structured Text

Draft IEC 61131-3 Structured Text for review and validation on the target platform.

![LogicLens Structured Text export](docs/images/tour-07-structured-text.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Description | Read the translation notes. Tests compare supported instruction patterns with the scan simulator. |
| 2 | Copy and download | Copies the code, or saves it as a `.st` file. |
| 3 | Warning | Unread operands (`?`) become FALSE, 0 or T#0ms in the code. Fill them in before using it. |
| 4 | Header | Program name, date, rung count, an advisory and the same warning, as comments in the code. |
| 5 | Program name | Taken from the program's name: the example name, or the image file. |
| 6 | Declarations | Every tag with its inferred type (BOOL, TON, CTU), plus helper variables such as the timer reset request. |
| 7 | Rung 0 as code | `MOTOR_OUT := (START_PB OR MOTOR_OUT) AND NOT STOP_PB;`, with the rung comment above it. |
| 8 | Unread preset | The timer preset that could not be read is marked in the code itself. |

### 8. Simulator

The motor-starter example, running. Start was pressed and released, and the seal-in keeps the
motor on.

![LogicLens scan simulator with power flow in green](docs/images/tour-08-simulator.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Run controls | **Run** scans continuously, **One scan** steps once, **Reset** clears every value. |
| 2 | Scan time | How long each simulated scan takes. Timers advance by this much per scan. |
| 3 | Scan counter | Scans run so far (3). |
| 4 | A field input | Click the name to press or release it. NO/NC sets how the device is wired. The number is what the PLC reads: Stop_PB is wired NC, so it reads 1 while released. |
| 5 | Wiring note | Stop, E-stop and overload devices default to NC, so they read 1 when healthy. |
| 6 | Outputs | Motor_Run and Run_Lamp are ON, OL_Alarm is off. |
| 7 | Timers and counters | Live accumulated time and counts. This program has none. |
| 8 | Live ladder | Green shows where power flowed in the last scan, rung by rung. |

### 9. Screenshot recognition, step 1: recognise

A real RSLogix 500 screenshot, dropped into the **Image** tab and recognised.

![LogicLens recognising a ladder diagram screenshot](docs/images/tour-09-recognise.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Image input | Switches from text to image. |
| 2 | Drop zone | Drag in a screenshot or photo, or choose a file. PNG, JPEG or WEBP up to 8 MB, processed in memory and never stored. On a phone there is also a **Take photo** button. |
| 3 | Detected instructions | Every symbol the detector found, boxed and labelled with the instruction and its confidence (XIC 87 %, OTE 89 % and so on). |
| 4 | Recognise | Sends the image to the recognition server. |
| 5 | Result summary | 3 rungs recognised by the `yolo-onnx` engine in about 1.5 s, image quality 100/100. |
| 6 | Recognised ladder text | The rungs as text, including the parallel branch in rung 0001 and every address read by OCR. It matches the hand-written ground truth exactly. |
| 7 | Review hint | Check the text against the image. `?` marks anything that could not be read. |
| 8 | Review in editor and analyse | Copies the text into the editor and runs the analysis (step 10). |
| 9 | Results area | Stays empty until you have reviewed the recognised text. |
| 10 | Server status | "vision on": the recognition engine is ready. |

### 10. Screenshot recognition, step 2: analyse

The recognised program, analysed like any other.

![LogicLens analysis of the recognised screenshot](docs/images/tour-10-recognised.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Editor | The recognised rungs with their rung numbers. Edit anything and analyse again. |
| 2 | Pipeline | The first stage now ran: Recognise image, yolo-onnx, 3 rungs, 1.51 s. |
| 3 | Program name | Named after the image file. |
| 4 | Redrawn diagram | The screenshot's program drawn as a clean ladder: two contacts in series, a parallel branch, three NC contacts. |
| 5 | Findings | 1 low finding: none of the 3 rungs has a comment. |

### 11. History

Every analysis is kept in your browser so you can come back to it.

![LogicLens history of past analyses](docs/images/tour-11-history.png)

| # | What you see | What it means |
|---|---|---|
| 1 | History | The last analyses (up to 50), stored only in this browser. Images are never kept. |
| 2 | Export and Clear all | Downloads the history as JSON, or deletes it. |
| 3 | From an image | Named after the screenshot it came from. |
| 4 | Details | Source (image or text), date and time, platform and number of rungs. |
| 5 | Top findings | The most important findings at a glance. |
| 6 | Risk score | Complete analyses show a score, grade and findings by severity. If a rung failed to parse, History shows **Incomplete** and exports a null score. |
| 7 | Delete | Removes this entry. |
| 8 | Reopen | Click a name to open that analysis in the Analyzer again. |

## Quick start

| Option | How | Needs |
|---|---|---|
| **No install** | Open [`LogicLens.html`](LogicLens.html) in a browser: the whole app in one file | A browser |
| **Windows, full app** | Double-click [`Start-LogicLens.cmd`](Start-LogicLens.cmd) | Node.js 22+, Python 3.12 or 3.13, [Tesseract OCR](https://github.com/UB-Mannheim/tesseract/wiki) for tag names |
| **Docker** | `docker compose up --build`, then open http://localhost:8080 | Docker |

`LogicLens.html` runs text analysis, all checks, Structured Text and the simulator offline.
Screenshot recognition and AI need the API, which the other two options start.

On its first start, `Start-LogicLens.cmd` installs the web packages (1 to 2 minutes) and the API's
Python packages (2 to 5 minutes, in the "LogicLens API" window). After that it starts in seconds
and opens http://localhost:5173. Close both windows to stop. Double-clicking it again while
LogicLens is running just reopens the browser.

Manual setup is under [Development](#development).

### Protected deployment

Use Docker Compose v2 with support for `!reset`. Set `LOGICLENS_API_KEYS` through your secret manager
or the host environment. Use a separate random key for each client, separated by commas, with
16 to 512 printable ASCII characters per key. Keep keys out of source control.

```bash
docker compose -f docker-compose.yml -f compose.production.yml up -d --build --wait
curl -fsS http://127.0.0.1:8080/health
```

The override requires authentication, defaults to local YOLO and OCR, and exposes only nginx on
`127.0.0.1:8080`. Confirm that health reports `"auth":"api_key"` and that an unauthenticated
request to `/api/meta` returns 401. Put a TLS reverse proxy in front of nginx before granting
network access. Enter the client key in **Analysis settings**. Keep the optional Claude integration
disabled until its privacy, model availability and live behaviour have been verified for the deployment.

## How it works

```mermaid
flowchart TB
    IMG["Screenshot or photo"] --> API["Recognition API<br/>YOLOv8 + OCR, or Claude vision"]
    API -- "ladder text, ? = unread" --> ED["Review in the editor"]
    TXT["Pasted ladder text<br/>Studio 5000 · RSLogix · IEC aliases"] --> ED
    ED --> ENG

    subgraph ENG["Analysis engine (TypeScript, runs in the browser)"]
        direction LR
        P["Parse"] --> X["Cross-reference<br/>and signal trace"]
        X --> C["32 checks<br/>and risk score"]
        C --> F["Corrections<br/>as patches"]
        F --> ST["Structured Text<br/>IEC 61131-3"]
    end

    ENG --> OUT["Findings · ladder diagram · simulator · Markdown report · history"]
```

Input is **LogicLens Ladder Text**: the neutral text that Studio 5000 and RSLogix copy to the
clipboard, plus IEC aliases (`NO`, `NC`, `COIL`, `SET`, `RESET`). The grammar, limits and error
codes are in [`contract/README.md`](contract/README.md). The TypeScript and Python parsers share
41 test vectors and must agree on every one.

```text
// Motor start/stop with seal-in
[XIC(START_PB),XIC(MOTOR_OUT)]XIO(STOP_PB)OTE(MOTOR_OUT);
// Overload delay timer (preset unreadable on the printout)
XIC(MOTOR_OUT)XIC(OVL_FAULT)TON(DELAY_TMR,?,0);
```

On the built-in demo program (8 rungs) LogicLens reports a risk score of 85/100.
It flags 1 critical, 2 high and 7 medium findings and offers 5 patches to review.

## What it checks

| Area | Checks |
|---|---|
| Outputs and coils | `DUPLICATE_OUTPUT` · `MIXED_OUTPUT_TYPES` · `LATCH_WITHOUT_UNLATCH` · `UNLATCH_WITHOUT_LATCH` · `UNCONDITIONAL_OUTPUT` · `MISSING_SEAL_IN` |
| Safety | `ESTOP_IN_STANDARD_LOGIC` · `STOP_EXAMINED_WITH_XIO` · `MISSING_INTERLOCK` · `BRANCH_BYPASSED` |
| Logic (satisfiability) | `DEAD_RUNG` · `CONTRADICTORY_CONTACTS` · `ALWAYS_TRUE` · `REDUNDANT_CONTACT` · `SCAN_ORDER_DELAY` |
| Timers and counters | `TIMER_INSTANCE_REUSED` · `TIMER_PRESET_INVALID` · `UNDEFINED_TIMER_REFERENCE` · `RTO_NO_RESET` · `COUNTER_PRESET_INVALID` · `COUNTER_NO_RESET` · `ONE_SHOT_STORAGE_REUSED` |
| Program flow | `JUMP_TARGET_MISSING` · `LABEL_DUPLICATE` · `LBL_NOT_FIRST` · `BACKWARD_JUMP` · `MCR_UNBALANCED` |
| Data | `DIVIDE_BY_ZERO` · `UNKNOWN_OPERANDS` |
| Maintainability | `UNUSED_INTERNAL` · `MISSING_COMMENT` · `NAMING_INCONSISTENCY` |

Each check is either a deterministic rule based on the parsed logic or a heuristic that depends
on tag names, and every finding says which one it is. The risk score combines all findings, with
weights $w$ = 0.45 (critical), 0.25 (high), 0.10 (medium) and 0.02 (low):

$$\text{risk} = 100 \times \Big(1 - \prod_{\text{findings}} (1 - w)\Big)$$

## Architecture

```mermaid
flowchart TB
    subgraph BR["Browser"]
        direction LR
        UI["React app"] --> EN["TypeScript engine<br/>parse · checks · ST · simulator"]
        UI --> HI[("History<br/>localStorage")]
    end

    subgraph SRV["Server (Docker Compose)"]
        direction LR
        NG["nginx<br/>static app · strict CSP"] --> SEC["FastAPI guards<br/>API keys · CORS · rate limits<br/>upload caps · CPU queue"]
        SEC --> SEL{"Recognition<br/>engine"}
        SEL --> YO["YOLOv8 ONNX + OCR<br/>then the assembler"]
        SEL --> CL["Claude vision"]
        SEL --> HY["Hybrid"]
        YO --> REF["Reference parser<br/>(contract)"]
        CL --> REF
        HY --> REF
        SEC --> AI["Explain · chat"]
    end

    BR -- "images and AI requests only" --> SRV
    SRV -.-> RD[("Redis<br/>rate limits")]
    SRV -.-> ANT["Anthropic API<br/>(optional)"]
```

- **Text analysis runs locally.** Recognition sends the image to the API. Optional AI features send program data to the configured provider.
- **Four recognition engines.**
  - `yolo-onnx`: detector plus OCR, CPU only.
  - `claude-vision`: Claude reads the image.
  - `hybrid`: YOLO boxes guide Claude's reading, and each half falls back to the other.
  - `stub`: for demos.
  - `LOGICLENS_ENGINE=auto` picks the best engine that is configured.
- **Hardened uploads with zero retention.**
  - Uploads are streamed with a size cap, checked by magic bytes and decoded with pixel caps to stop decompression bombs.
  - Images are never written to disk.
  - A bounded CPU queue answers `503` with `Retry-After` instead of falling over, and the web app retries.
- **Security in depth.** The API supports optional API keys, Redis-backed rate limits (separate ones for AI calls) and a CORS allow-list. nginx applies a strict Content Security Policy, and the containers run read-only.

### Screenshot recognition, step by step

```mermaid
sequenceDiagram
    autonumber
    actor U as Engineer
    participant W as Web app
    participant A as FastAPI
    participant D as YOLOv8 (ONNX)
    participant O as Tesseract OCR
    U->>W: Drop a screenshot
    W->>A: POST /api/analyze/parse
    Note over A: Size cap, type check,<br/>decode with pixel caps
    A->>D: Detect symbols, rails and branches
    D-->>A: Boxes and classes
    A->>O: Read each operand
    O-->>A: Tag text, or ? when unreadable
    Note over A: Assemble rungs, re-parse<br/>with the contract parser
    A-->>W: Rungs, boxes, confidence, warnings
    W->>U: Overlay and recognised text, for review
    U->>W: Review in editor and analyse
    Note over W: The engine analyses<br/>the program locally
```

## The model

```mermaid
flowchart TB
    GEN["Dataset generator v2<br/>6 visual styles · 4 platforms<br/>3 augmentation levels"] --> DS[("2,600 synthetic images<br/>45,000+ labels")]
    DS --> TR["Train YOLOv8n"]
    TR --> EXP["Export to ONNX<br/>test mAP50 0.891"]
    EXP --> BE["Backend serves<br/>logiclens-yolov8n.onnx"]
    BE -. "corrections reviewed in the editor (planned)" .-> REAL[("Real labelled data")]
    REAL -.-> TR
```

The generator in [`ml/generator/`](ml/generator) draws ladder diagrams the way real tools do:

- **Visual styles:** Studio 5000, RSLogix 500, TIA Portal, IEC, dark themes and printed pages.
- **Labels:** tight boxes for every symbol, plus the power rails and branch connectors that the assembler needs to rebuild rungs.

Details are in [`ml/models/model_card.md`](ml/models/model_card.md) and
[`ml/reports/dataset_report.md`](ml/reports/dataset_report.md).

## Measured results

| What | Result | Source |
|---|---|---|
| Detector, synthetic test split (300 images) | mAP50 0.891 · mAP50-95 0.821 · precision 0.84 · recall 0.86 | [`metrics.json`](ml/models/metrics.json) |
| Real RSLogix 500 screenshot | All 3 rungs and every operand exact | [`sample_prediction.json`](ml/reports/sample_prediction.json) |
| Archived evaluation, 150 synthetic test images using the previous scorer | Instruction F1 0.84 · operands read 44 % · whole program exact 2.7 % | [`e2e_eval.json`](ml/reports/e2e_eval.json) |

A local smoke test with the current scorer and four augmented synthetic images returned all four
responses but only 3 of 24 exact rungs, 41.76% operand accuracy and no fully correct programs.
This small sample illustrates why every recognised instruction and operand needs review.
Even a plausible tag can be wrong without a `?` marker.

## How it's tested

The [CI workflow](.github/workflows/ci.yml) runs on pushes to main and fix branches and on pull
requests. It builds the web and single-file apps, runs the test suites and dependency checks, and
starts nginx, FastAPI and Redis for Chromium and authenticated deployment checks.

| Package | Local tests passed | Coverage or scope |
|---|---|---|
| `web/` | 416 | 93.58% line coverage overall, 97.83% for the engine. Includes parser parity, simulation, Structured Text and UI components |
| `backend/` | 387 | 94% statement coverage. Includes real Tesseract, ONNX Runtime and Redis |
| `ml/` | 159 | Generator, model export, decoder parity, assembler and evaluation. Some optional tests need training dependencies and weights |
| `contract/` | 78 | Reference parser and shared test vectors |

The separate Chromium smoke test covers desktop and mobile workflows, recognition, simulation,
download, offline reload and the standalone file. Automated Claude tests use a fake client.

## Development

```bash
# Web app with Node.js 22+ at http://localhost:5173 (proxies /api to 127.0.0.1:8000)
cd web && npm ci && npm run dev
npm test                      # unit + integration
npm run build:standalone      # writes web/standalone/LogicLens.html

# API from the repository root in another terminal, Python 3.12 or 3.13, Tesseract on PATH for tag names
cd backend && pip install -r requirements-dev.txt
LOGICLENS_YOLO_ONNX=../ml/models/logiclens-yolov8n.onnx python -m uvicorn app.main:app --port 8000
python -m pytest
```

The npm scripts call `node node_modules/...` directly on purpose. npm's Windows `.cmd` shims
break in folders whose path contains `&`.

### API

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Liveness and version |
| `GET` | `/api/meta` | Active engine, limits, AI status |
| `POST` | `/api/analyze/parse` | Image to program JSON (multipart `file`, optional `platform`) |
| `POST` | `/api/analyze/text` | Ladder text to program JSON |
| `POST` | `/api/analyze/explain` | Claude explanation of a program and its findings |
| `POST` | `/api/chat` | Follow-up questions about a program |

Every error uses one envelope, `{"error": {"code", "message", "request_id", "details"}}`, described in
[`contract/README.md`](contract/README.md#5-error-envelope-all-backend-errors).

### Configuration

| Variable | Default | Purpose |
|---|---|---|
| `LOGICLENS_ENGINE` | `auto` | `auto`, `yolo`, `claude`, `hybrid` or `stub` |
| `LOGICLENS_YOLO_ONNX` | not set | Path to the detector, e.g. `ml/models/logiclens-yolov8n.onnx` |
| `ANTHROPIC_API_KEY` | not set | Turns on Claude vision, explain and chat |
| `LOGICLENS_API_KEYS` | not set (open) | Comma-separated keys that clients send in `X-API-Key` |
| `REDIS_URL` | not set (in-memory) | Shared rate limits across workers |
| `LOGICLENS_CORS_ORIGINS` | `http://localhost:5173` | Allowed browser origins |
| `LOGICLENS_OCR` / `LOGICLENS_TESSERACT_CMD` | `true` / `tesseract` | Operand OCR |
| `LOGICLENS_MAX_UPLOAD_MB` | `8` | Upload cap |
| `LOGICLENS_DOCS` | `false` | Serves the OpenAPI docs at `/docs` |

### Project structure

```text
├── contract/             Ladder text grammar, program JSON schema, detector classes, shared test vectors
├── web/                  React app + TypeScript engine (parse, trace, checks, corrections, ST, simulator)
├── backend/              FastAPI: recognition engines, Claude explain/chat, security, Dockerfile
├── ml/                   Dataset generator, training / export / evaluation tools, pilot ONNX model
├── samples/              Real RSLogix 500 screenshot used in tests
├── docs/images/          README screenshots
├── LogicLens.html        Single-file build: open it, no install
├── Start-LogicLens.cmd   Windows launcher
└── docker-compose.yml    nginx + FastAPI + Redis
```

## Roadmap

- **Real training data.** Synthetic data took the pilot to 0.89 mAP50. Real HMI photos and IDE screenshots with corrected labels are what will raise end-to-end accuracy. Corrections currently stay in the browser. Any future collection would require consent.
- **Hybrid engine in production.** It is implemented and tested against a fake client. Next is a live-key probe before users see it.
- **Hosted SaaS.** Accounts and billing.
- **Android.** The web app is an installable PWA. Next is a Capacitor or Trusted Web Activity wrapper for the Play Store.

## Safety

LogicLens is advisory. It does not certify safety functions (IEC 61508 / IEC 61511) and cannot see
field wiring or hardware configuration. A qualified engineer must verify any change before it
reaches a live system. Emergency stops belong in hard-wired or safety-rated circuits, which is also
what the `ESTOP_IN_STANDARD_LOGIC` check says.

## License

Copyright (C) 2026 Mahim Trivedi.

LogicLens is free software under the [GNU Affero General Public License v3.0](LICENSE). If you run a
modified version as a network service, you must offer its source code to the users of that service.
The pilot detector is trained with [Ultralytics YOLOv8](https://github.com/ultralytics/ultralytics),
which is also AGPL-3.0.
