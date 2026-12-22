# App tour

Every screen in LogicLens, with what each part means. The numbers on a screenshot match the table
below it. Click a screenshot to see it full size.

[← Back to the README](../README.md)

1. [Home](#1-home)
2. [Analyzer](#2-analyzer)
3. [Findings](#3-findings)
4. [Ladder diagram](#4-ladder-diagram)
5. [Signal trace](#5-signal-trace)
6. [Corrections](#6-corrections)
7. [Structured Text](#7-structured-text)
8. [Simulator](#8-simulator)
9. [Recognise a screenshot](#9-recognise-a-screenshot)
10. [Analyse the recognised program](#10-analyse-the-recognised-program)
11. [History](#11-history)

## 1. Home

One click loads a faulty demo program and analyses it.

![LogicLens home page with numbered callouts](images/tour-01-home.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Logo and version | LogicLens, version 2. Shown on every page. |
| 2 | Main menu | **Home**. **Analyzer**, the workbench. **History**, past analyses kept in your browser. **Docs**, the ladder text format and the list of checks. |
| 3 | Headline and summary | Run 32 checks, trace signals and test changes in the simulator. |
| 4 | Start buttons | **Analyse your own** opens an empty editor. **Try the demo** analyses an example with common faults. |
| 5 | Example diagram | Rungs 0 and 4 both write to `MOTOR_OUT`. Open the finding to see why this matters. |
| 6 | Example programs | Load a working circuit to trace signals and try the simulator. |
| 7 | Server status | Green means the recognition server is reachable. "vision on" means screenshot recognition is ready. "AI off" means no Claude key is configured. Text analysis works even without a server. |

## 2. Analyzer

The demo program after **Analyse**. Input is on the left and results are on the right. This is the
**Overview** tab.

![LogicLens analyzer showing the overview of an analysed program](images/tour-02-analyzer.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Input type | **Ladder text** to paste a program, **Image** to recognise a screenshot (screens 9 and 10). |
| 2 | Load an example | Six built-in programs, from this faulty demo to a bottle-filling line. |
| 3 | Ladder text editor | One rung per line, `//` for comments, `[ , ]` for parallel branches. Syntax mistakes are reported as you type. |
| 4 | Platform and Analyse | The notation: Rockwell, Siemens, Schneider, Mitsubishi, Omron, ABB or generic IEC. **Analyse**, or Ctrl+Enter, runs everything. |
| 5 | Pipeline | Each stage with its time: recognise image (skipped for text), parse, trace, checks, corrections, Structured Text. The whole analysis takes milliseconds and runs in the browser. |
| 6 | Result tabs | Overview, Diagram, Signal trace, Findings (10), Corrections, Structured Text, Simulator, AI explain. |
| 7 | Export | Downloads a Markdown report or the full analysis as JSON. |
| 8 | Risk score | 0 to 100, combining all findings weighted by severity. Here it is 85, Critical: 1 critical, 2 high and 7 medium findings. |
| 9 | Program statistics | Rungs, instructions, tags, inputs, outputs, timers, counters and parse errors. |
| 10 | Advisory note | Rules inspect the parsed logic. Heuristics can depend on tag names. A qualified engineer must verify any change. |
| 11 | Review checklist | 19 items, each marked found, not found or not applicable. Some need safety context that a program alone cannot give. |
| 12 | Analysis settings | The program name, optional context for the AI, an API key if the server requires one, and a button that checks the server again. |
| 13 | Server status | As on the home page. |

## 3. Findings

Every problem found, most severe first.

![LogicLens findings list with numbered callouts](images/tour-03-findings.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Findings tab | The badge counts the findings (10). |
| 2 | Severity filter | Shows all findings, or only the critical, high, medium or low ones. |
| 3 | Basis filter | Rules and heuristics, deterministic rules only, or heuristics only. |
| 4 | Severity and title | **CRITICAL**: MOTOR_OUT is driven by 2 coils. |
| 5 | Rule details | The rule ID (`DUPLICATE_OUTPUT`), whether it is a deterministic rule or a heuristic, the confidence, and the rungs involved (0 and 4). |
| 6 | Tags involved | The tag this finding is about. |
| 7 | Explanation | Rung 4 wins and overwrites the value from rung 0. Instructions in between can still read the earlier value. |
| 8 | What to do | What to review before you change the logic. |
| 9 | Standard | The standard behind the check, IEC 61131-3 here. |
| 10 | Show | Jumps to the flagged instructions in the ladder diagram. |
| 11 | A heuristic finding | `ESTOP_IN_STANDARD_LOGIC` is a heuristic with 70% confidence. It relies on the tag name E_STOP, and the finding says so. |

## 4. Ladder diagram

The program redrawn as a ladder diagram, with the findings marked on it.

![LogicLens ladder diagram with flagged instructions](images/tour-04-diagram.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Legend | A dashed outline marks an instruction named in a finding, and its colour shows the severity. Click any instruction for its details. |
| 2 | Rung number | Rung 0000, numbered as in the PLC software. |
| 3 | Rung comment | The `//` comment written above the rung. |
| 4 | Seal-in branch | MOTOR_OUT in parallel with START_PB keeps the motor running after Start is released. |
| 5 | Flagged contact (medium) | [XIO](https://www.rockwellautomation.com/en-no/docs/studio-5000-logix-designer/39-00/contents-ditamap/instruction-set/bit-instructions1/examine-if-open--xio-1.html) tests whether `STOP_PB` is clear. Check the field wiring and signal mapping before changing the logic. |
| 6 | Flagged coil (critical) | MOTOR_OUT is written here and again in rung 4: the double coil. |
| 7 | Timer block | TON DELAY_TMR with preset `?`. The preset was unreadable on the printout, so it is flagged instead of guessed. |

## 5. Signal trace

For every output, the condition that drives it, written as logic.

![LogicLens signal trace showing what drives each output](images/tour-05-signal-trace.png)

| # | What you see | What it means |
|---|---|---|
| 1 | What drives each output | Each rung's condition, read the way the PLC scans it: series contacts are AND, parallel branches are OR. |
| 2 | Rung 0 | MOTOR_OUT = (START_PB OR MOTOR_OUT) AND NOT STOP_PB: the start/stop circuit with its seal-in. |
| 3 | Rung 4 | MOTOR_OUT is driven again, by REMOTE_START alone. This is the second writer behind the double-coil finding. |
| 4 | Rung 7 | AUTO_MODE AND NOT AUTO_MODE can never be true, so AUTO_LAMP can never light. This is the dead-rung finding. |
| 5 | Cross-reference | Every tag, with the rungs that read and write it, and a filter. |

## 6. Corrections

Suggested fixes as patches you can review, select and load into the editor.

![LogicLens correction patches with before and after](images/tour-06-corrections.png)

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

## 7. Structured Text

Draft IEC 61131-3 Structured Text for review and validation on the target platform.

![LogicLens Structured Text export](images/tour-07-structured-text.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Description | The export is a draft. A subset of instructions is tested against the simulator. |
| 2 | Copy and download | Copies the code, or saves it as a `.st` file. |
| 3 | Translation notes | Unread operands (`?`) become FALSE, 0 or T#0ms, or skip the write, and are marked in the code. Fill them in before using it. Here a second note says the timer reset takes effect one scan later. |
| 4 | Header | The date, rung count, an advisory and the same notes, as comments in the code. |
| 5 | Program name | Taken from the program's name: the example name, or the image file. |
| 6 | Declarations | Every tag with its inferred type (BOOL, TON, CTU), plus helper variables such as the timer reset request. |
| 7 | Rung 0 as code | `MOTOR_OUT := (START_PB OR MOTOR_OUT) AND NOT STOP_PB;`, with the rung comment above it. |

## 8. Simulator

The motor-starter example, running. Start was pressed and released, and the seal-in keeps the
motor on.

![LogicLens scan simulator with power flow in green](images/tour-08-simulator.png)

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

## 9. Recognise a screenshot

A real RSLogix 500 screenshot, dropped into the **Image** tab and recognised. This feature is
[experimental](../README.md#how-far-to-trust-it).

![LogicLens recognising a ladder diagram screenshot](images/tour-09-recognise.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Image input | Switches from text to image. |
| 2 | Drop zone | Drag in a screenshot or photo, or choose a file: PNG, JPEG or WEBP up to 8 MB. The image goes to your LogicLens server, which processes it in memory and never stores it. On a phone there is also a **Take photo** button. |
| 3 | Detected instructions | Every symbol the detector found, boxed and labelled with the instruction and its confidence (XIC 87%, OTE 89% and so on). |
| 4 | Recognise | Sends the image to the recognition server. |
| 5 | Result summary | 3 rungs recognised by the `yolo-onnx` engine in about a second, image quality 100/100. |
| 6 | Recognised ladder text | The rungs as text, including the parallel branch in rung 0001 and every address read by OCR. For this screenshot it matches the hand-written ground truth exactly. |
| 7 | Review reminder | Recognition can misread addresses or miss branches. Compare each rung with the image. `?` marks anything that could not be read. |
| 8 | Review in editor and analyse | Copies the text into the editor and runs the analysis (screen 10). |
| 9 | Results area | Nothing is analysed until you have reviewed the recognised rungs. |
| 10 | Server status | "vision on": the recognition engine is ready. |

## 10. Analyse the recognised program

The recognised program, analysed like any other.

![LogicLens analysis of the recognised screenshot](images/tour-10-recognised.png)

| # | What you see | What it means |
|---|---|---|
| 1 | Editor | The recognised rungs with their rung numbers. Edit anything and analyse again. |
| 2 | Pipeline | The first stage now ran: Recognise image, yolo-onnx, 3 rungs, 1.09 s. |
| 3 | Program name | Named after the image file. |
| 4 | Redrawn diagram | The screenshot's program drawn as a clean ladder: two contacts in series, a parallel branch, three NC contacts. |
| 5 | Findings | 1 low finding: none of the 3 rungs has a comment. |

## 11. History

Every analysis is kept in your browser so you can come back to it.

![LogicLens history of past analyses](images/tour-11-history.png)

| # | What you see | What it means |
|---|---|---|
| 1 | History | The last analyses (up to 50), stored only in this browser. Images are never kept. |
| 2 | Export and Clear all | Downloads the history as JSON, or deletes it. |
| 3 | From an image | Named after the screenshot it came from. |
| 4 | Details | Source (image or text), date and time, platform and number of rungs. |
| 5 | Top findings | The most important findings at a glance. |
| 6 | Risk score | The score, grade and findings by severity. If a rung failed to parse, it shows **Incomplete** instead, like *My program* here, and exports a null score. |
| 7 | Delete | Removes this entry. |
| 8 | Reopen | Click a name to open that analysis in the Analyzer again. |
