# How LogicLens works

[← Back to the README](../README.md)

- [Overview](#overview)
- [Analysis engine](#analysis-engine)
- [Screenshot recognition](#screenshot-recognition)
- [The model](#the-model)
- [Measured results](#measured-results)
- [Tests](#tests)

## Overview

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

Text analysis runs entirely in the browser. The server is only used to recognise screenshots and for
the optional AI features. When Claude is turned on, the image or program you send to it also goes to
Anthropic.

## Analysis engine

The engine in [`web/src/engine/`](../web/src/engine) is plain TypeScript with no server calls. The
same input always gives the same result.

1. **Parse.** Input is LogicLens Ladder Text: the neutral text that Studio 5000 and RSLogix copy to
   the clipboard, plus IEC aliases (`NO`, `NC`, `COIL`, `SET`, `RESET`). The grammar, limits and
   error codes are in [`contract/README.md`](../contract/README.md). The TypeScript and Python
   parsers share 41 test vectors and must agree on every one.
2. **Trace.** It works out the condition behind every output and where each tag is read and written.
3. **Check.** 32 checks run on the parsed logic and fill in a 19-item review checklist. Some try
   every combination of inputs, up to a size limit, to prove that a rung can never be true or is
   always true.
4. **Correct.** Findings with a known fix become patches with before, after and steps to verify.
5. **Export.** The program becomes draft Structured Text, and can run in the scan simulator with
   normally-open (NO) and normally-closed (NC) field wiring.

### Risk score

The score combines all findings, with weights $w$ = 0.45 (critical), 0.25 (high), 0.10 (medium) and
0.02 (low):

$$\text{risk} = 100 \times \Big(1 - \prod_{\text{findings}} (1 - w)\Big)$$

The built-in demo has 1 critical, 2 high and 7 medium findings, which gives 85. If any rung fails to
parse, the analysis is marked incomplete and gets no score.

## Screenshot recognition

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

### Engines

| Engine | How it reads the image |
|---|---|
| `yolo-onnx` | The bundled detector plus OCR, on the CPU |
| `claude-vision` | Claude reads the image |
| `hybrid` | YOLO boxes guide Claude's reading, and each half falls back to the other |
| `stub` | Always returns a fixed demo program. For tests and demos |

`LOGICLENS_ENGINE=auto` picks the best engine that is configured.

### Privacy and security

- **Images are never written to disk.** They are processed in memory and dropped when the request ends.
- **Uploads are checked.** They are streamed with a size cap, identified by their first bytes and
  decoded with pixel caps to stop decompression bombs.
- **Busy servers say so.** A bounded CPU queue answers `503` with `Retry-After`, and the web app retries.
- **Access is controlled.** The API supports API keys, Redis-backed rate limits (separate ones for AI
  calls) and a CORS allow-list. nginx applies a strict Content Security Policy, and the containers run
  read-only.

The full security model is in [`backend/README.md`](../backend/README.md#security-model).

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

The generator in [`ml/generator/`](../ml/generator) draws ladder diagrams the way real tools do:

- **Visual styles:** Studio 5000, RSLogix 500, TIA Portal, IEC, dark themes and printed pages.
- **Labels:** tight boxes for every symbol, plus the power rails and branch connectors that the
  assembler needs to rebuild rungs.

The bundled detector is a pilot, trained for 1.6 hours on a CPU with synthetic images only. The
[model card](../ml/models/model_card.md) lists its per-class metrics and known weaknesses, and the
[dataset report](../ml/reports/dataset_report.md) describes the training data.

## Measured results

### Detector

On the synthetic test split (300 images): mAP50 0.891, mAP50-95 0.821, precision 0.84, recall 0.86.
Source: [`metrics.json`](../ml/models/metrics.json).

### Whole pipeline

This is the number that matters: is the recognised program right? It was measured in December 2026
by sending the 300 test images through the API with the `yolo-onnx` engine and comparing the result
with the program each image was drawn from.

| Images | Count | Instructions (F1) | Operands read | Rungs exact | Programs exact |
|---|---|---|---|---|---|
| All | 300 | 0.92 | 68% | 34% | 7% |
| Clean | 90 | 0.98 | 79% | 46% | 7% |
| Lightly degraded | 131 | 0.95 | 70% | 38% | 9% |
| Heavily degraded | 79 | 0.80 | 45% | 13% | 3% |

- **Operands read** counts tags and values that match exactly, on instructions that were recognised
  correctly.
- About 8% of operands come back as `?`. The rest of the misses are wrong but can look plausible, so
  every recognised rung needs a review.
- One real RSLogix 500 screenshot came out exactly right, all 3 rungs and every operand. It is a clean
  image in the style the generator imitates most closely, so treat it as a smoke test and not as
  evidence of real-world accuracy.

Sources: [`e2e_eval.json`](../ml/reports/e2e_eval.json) and
[`sample_prediction.json`](../ml/reports/sample_prediction.json).

To repeat it, start the API with the bundled model and run this from `ml/` with the
[test requirements](../ml/requirements-test.txt) installed:

```bash
python -m generator.generate --out data/v2-test --n-train 0 --n-val 0 --n-test 300 --seed 1 --imgsz-hint 736
python tools/eval_e2e.py --data data/v2-test --split test
```

## Tests

| Package | Tests | Coverage | What they cover |
|---|---|---|---|
| `web/` | 416 | 94% of lines, 98% for the engine | Parser parity, checks, simulation, Structured Text and UI components |
| `backend/` | 387 | 94% of statements | The API with real Tesseract, ONNX Runtime and Redis |
| `ml/` | 159 | | Generator, model export, decoder parity, assembler and evaluation. One needs the pretrained training weights |
| `contract/` | 78 | | Reference parser and shared test vectors |

The [CI workflow](../.github/workflows/ci.yml) runs on pushes to main and fix branches and on pull
requests. It builds the web and single-file apps, runs the test suites and dependency checks, and
starts nginx, FastAPI and Redis for Chromium and authenticated deployment checks. The Chromium test
covers desktop and mobile workflows, recognition, simulation, download, offline reload and the
single-file app. Automated Claude tests use a fake client.
