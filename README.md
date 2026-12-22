<div align="center">

<img src="web/public/icon.svg" width="84" alt="LogicLens logo">

# LogicLens

**Find the fault in your ladder logic.**

Paste PLC rungs. LogicLens runs 32 checks, explains every finding, suggests fixes
and lets you test them in a scan simulator, right in your browser.

[![LogicLens checks](https://github.com/robofan45/logicLens/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/robofan45/logicLens/actions/workflows/ci.yml)
[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![ONNX Runtime](https://img.shields.io/badge/ONNX_Runtime-005CED?logo=onnx&logoColor=white)
![YOLOv8](https://img.shields.io/badge/YOLOv8-111F68)

[See it work](#see-it-work) · [Try it](#try-it) · [What it checks](#what-it-checks) · [How far to trust it](#how-far-to-trust-it) · [App tour](docs/app-tour.md) · [How it works](#how-it-works)

<p><img src="docs/images/hero.png" alt="LogicLens analyzer: a ladder program on the left; risk score 85 of 100, program statistics and the review checklist on the right" width="100%"></p>

</div>

Ladder logic runs machines all over the world, and it is usually reviewed by eye. The same few
mistakes keep coming back: a coil written in two places, an alarm that latches and never clears, an
emergency stop handled in standard logic. LogicLens does that first review in milliseconds.

> [!IMPORTANT]
> LogicLens is advisory. A qualified engineer must verify any change before it reaches a live
> system. See [Safety](#safety).

## See it work

This motor starter worked until someone added a remote start as its own rung:

```text
// Motor start/stop with seal-in (STOP_PB is wired NC)
[XIC(START_PB),XIC(MOTOR_OUT)]XIC(STOP_PB)OTE(MOTOR_OUT);
// Remote start, added later
XIC(REMOTE_START)OTE(MOTOR_OUT);
```

Now the Start button does nothing, and the Stop button cannot stop a remote start. Both rungs write
`MOTOR_OUT`, so the second one overwrites the first on every scan. Paste those lines into LogicLens:

<p align="center">
<img src="docs/images/feature-findings.png" width="410" alt="Critical finding: MOTOR_OUT is driven by 2 coils, in rungs 0 and 1, with an explanation and advice">
<img src="docs/images/feature-diagram.png" width="410" alt="Ladder diagram of the two rungs with both MOTOR_OUT coils outlined in red">
</p>

**It names the fault,** says why it matters and what to check first, and marks the rungs on a ladder
diagram drawn from your text.

<p align="center">
<img src="docs/images/feature-corrections.png" width="410" alt="Suggested correction that merges the two coils, shown before and after">
<img src="docs/images/feature-simulator.png" width="410" alt="Simulator with power flowing through all of rung 0 in green while the MOTOR_OUT output reads off">
</p>

**It suggests a change,** before and after, with steps to verify it. Nothing is applied for you. Then
the simulator lets you prove it: Start is pressed and rung 0 has power, but `MOTOR_OUT` is still off.

You also get:

- **Signal trace:** the condition behind every output, and where each tag is read and written.
- **Structured Text:** a draft IEC 61131-3 version of your program.
- **Reports:** the full review as Markdown or JSON.
- **Screenshot recognition (experimental):** turns a picture of a ladder diagram into rungs you can check and edit.
- **Claude explanations (optional):** a walkthrough of the program and follow-up questions, with your own API key.

The [app tour](docs/app-tour.md) explains every screen.

## Try it

- **Quickest, nothing to install:** open [`LogicLens.html`](LogicLens.html), click **Download raw
  file**, then open the downloaded file in your browser. All 32 checks, the corrections, Structured
  Text and the simulator work offline from that one file.
- **Windows, with screenshot recognition:** download this repository and double-click
  [`Start-LogicLens.cmd`](Start-LogicLens.cmd). You need Node.js 22 or newer. For screenshots you also
  need Python 3.12 or 3.13 and [Tesseract OCR](https://github.com/UB-Mannheim/tesseract/wiki).
- **Docker, everything included:** run `docker compose up --build`, then open http://localhost:8080.

Then click **Try the demo**: eight rungs with ten findings, from a double coil to a lamp that can
never light.

**To check your own program,** copy rungs as text from Studio 5000 or RSLogix and paste them in. For
other PLCs, type them with `NO`, `NC`, `COIL`, `SET` and `RESET`, and pick the notation: Rockwell,
Siemens, Schneider, Mitsubishi, Omron, ABB or generic IEC. The [text format](contract/README.md) is
documented in full.

**Your program stays with you.** Text analysis runs in your browser and sends nothing to a server.
Only screenshots and the optional Claude features use one, and images are never stored.

## What it checks

| Area | Checks |
|---|---|
| **Outputs** | Double coil · OTE mixed with latch/unlatch · latch without unlatch · unlatch without latch · output with no condition · missing seal-in |
| **Safety** | Emergency stop in standard logic · stop examined with XIO · missing interlock · contacts bypassed by an empty branch |
| **Logic** | Rung that can never be true · contradictory contacts · condition that is always true · redundant contact · bit read one scan late |
| **Timers and counters** | Timer or counter used twice · invalid timer preset · invalid counter preset · counter never reset · retentive timer never reset · timer read but never driven · one-shot storage bit reused |
| **Program flow** | Jump to a missing label · duplicate label · label not first on its rung · backward jump · unbalanced MCR zone |
| **Data** | Division by zero · unread operand (`?`) |
| **Maintainability** | Unused internal bit · rungs without comments · inconsistent naming |

Every finding says whether it comes from a deterministic rule or a heuristic that depends on tag
names, and how confident it is. Together they give one [risk score](docs/architecture.md#risk-score)
from 0 to 100. The **Docs** page in the app explains each check.

## How far to trust it

| Part | What to expect |
|---|---|
| **Checks, signal trace, simulator** | **Well tested.** The same input always gives the same result, and tests cover 98% of the engine's lines. A heuristic can still be wrong, because it goes by tag names. |
| **Corrections** | **Suggestions.** Verify scan order and intended behaviour before you use one. |
| **Structured Text** | **Draft.** A subset of instructions is tested against the simulator. Validate it on your target platform. |
| **Screenshot recognition** | **Experimental.** On 300 synthetic test images it found 91% of instructions and read 68% of tags and values. One rung in three came out exactly right. A wrong tag can look plausible, so compare every rung with the image. |
| **Claude explanations** | **Off by default.** So far tested only with a simulated Claude, not the live service. |

[Full results and how to repeat them](docs/architecture.md#measured-results)

## How it works

```mermaid
flowchart TB
    TXT["Ladder text"] --> ED["Editor"]
    IMG["Screenshot"] --> API["Server<br/>YOLOv8 + OCR, or Claude"]
    API -- "rungs for you to check" --> ED
    ED --> ENG

    subgraph ENG["Analysis engine, in your browser"]
        direction LR
        P["Parse"] --> X["Trace<br/>signals"]
        X --> C["Run<br/>32 checks"]
        C --> F["Suggest<br/>corrections"]
        F --> ST["Write<br/>Structured Text"]
    end

    ENG --> OUT["Findings · diagram · simulator · report"]
```

| Guide | What it covers |
|---|---|
| [App tour](docs/app-tour.md) | Every screen, with numbered screenshots |
| [How LogicLens works](docs/architecture.md) | Engine, screenshot recognition, the model, results and tests |
| [Setup and deployment](docs/deployment.md) | Windows launcher, Docker, API keys and settings |
| [Ladder text format](contract/README.md) | Grammar, limits and error codes |
| [API reference](backend/README.md) | Endpoints, all settings, errors and the security model |
| [Model card](ml/models/model_card.md) | Training data, accuracy per symbol and known weaknesses |

## Development

```bash
# Web app at http://localhost:5173 (Node.js 22 or newer)
cd web
npm ci
npm run dev         # start the app
npm test            # run its tests

# API at http://localhost:8000 (Python 3.12 or 3.13), in a second terminal
cd backend
pip install -r requirements-dev.txt
export LOGICLENS_YOLO_ONNX=../ml/models/logiclens-yolov8n.onnx
python -m uvicorn app.main:app --port 8000
python -m pytest    # run its tests
```

More than 1,000 automated tests cover the engine, the app, the API and the ML tools.
[CI](.github/workflows/ci.yml) runs them on every push to main and every pull request. It also starts
the full Docker stack and tests it in Chromium.

```text
├── web/                  React app and the TypeScript analysis engine
├── backend/              FastAPI: screenshot recognition, Claude, security
├── ml/                   Dataset generator, training and evaluation tools, the ONNX model
├── contract/             Ladder text grammar, JSON schema and shared test vectors
├── docs/                 Guides and screenshots
├── samples/              Real RSLogix 500 screenshot used in tests
├── LogicLens.html        Offline app in one file
├── Start-LogicLens.cmd   Windows launcher
└── docker-compose.yml    nginx, FastAPI and Redis
```

The npm scripts call `node node_modules/...` directly on purpose: npm's Windows `.cmd` shims break
in folders whose path contains `&`.

## Roadmap

- **Real training data.** The detector has only seen synthetic images. Real HMI photos and IDE
  screenshots with corrected labels are what will raise its accuracy. Collecting any would require consent.
- **Hybrid recognition.** YOLO and Claude together. It is built and tested with a simulated Claude.
  Next is a test with a live key.
- **Hosted version.** Accounts and billing.
- **Android.** The web app already installs as a PWA. Next is a Play Store wrapper.

## Safety

LogicLens is advisory. It does not certify safety functions (IEC 61508 / IEC 61511) and cannot see
field wiring or hardware configuration. A qualified engineer must verify any change before it
reaches a live system. Emergency stops belong in hard-wired or safety-rated circuits, which is also
what LogicLens says when it finds one in standard logic.

## License

Copyright (C) 2026 Mahim Trivedi.

LogicLens is free software under the [GNU Affero General Public License v3.0](LICENSE). If you run a
modified version as a network service, you must offer its source code to the users of that service.
The pilot detector is trained with [Ultralytics YOLOv8](https://github.com/ultralytics/ultralytics),
which is also AGPL-3.0.
