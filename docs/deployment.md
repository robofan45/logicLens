# Setup and deployment

[← Back to the README](../README.md)

| Option | Best for | What works |
|---|---|---|
| [Single file](#single-file) | A quick try, or a PC without internet access | Text analysis |
| [Windows launcher](#windows-launcher) | Daily use on one PC | Everything |
| [Docker](#docker) | The full stack on any machine | Everything |
| [Protected deployment](#protected-deployment) | Sharing it with a team | Everything, behind an API key |

Claude explanations also need your own Anthropic API key.

## Single file

[`LogicLens.html`](../LogicLens.html) is the whole app in one file. On GitHub, open it and click
**Download raw file**, then open the downloaded file in a browser. It needs no install, no server
and no internet connection.

## Windows launcher

You need Node.js 22 or newer. For screenshot recognition you also need Python 3.12 or 3.13, and
[Tesseract OCR](https://github.com/UB-Mannheim/tesseract/wiki) to read tag names. Without Python,
text analysis still works.

1. Download or clone the repository.
2. Double-click [`Start-LogicLens.cmd`](../Start-LogicLens.cmd).

The first start installs the web packages (1 to 2 minutes) and the API's Python packages (2 to 5
minutes, in the "LogicLens API" window). After that it starts in seconds and opens
http://localhost:5173. Double-clicking it again while LogicLens is running just reopens the
browser. Close both windows to stop.

## Docker

```bash
docker compose up --build
```

Then open http://localhost:8080. This starts nginx, the API with the bundled recognition model and
Redis. Everything listens on this computer only.

## Protected deployment

Use Docker Compose v2 with support for `!reset`. Set `LOGICLENS_API_KEYS` through your secret manager
or the host environment. Use a separate random key for each client, separated by commas, with
16 to 512 printable ASCII characters per key. Keep keys out of source control.

```bash
docker compose -f docker-compose.yml -f compose.production.yml up -d --build --wait
curl -fsS http://127.0.0.1:8080/health
```

The override requires authentication, defaults to local YOLO and OCR, and exposes only nginx on
`127.0.0.1:8080`. Before you give anyone access:

1. Confirm that health reports `"auth":"api_key"`.
2. Confirm that an unauthenticated request to `/api/meta` returns 401.
3. Put a TLS reverse proxy in front of nginx.
4. Enter the client key in **Analysis settings** in the app.

Keep the optional Claude integration disabled until its privacy, model availability and live
behaviour have been verified for the deployment.

## Settings

These are the ones you are most likely to need. The full list is in
[`backend/README.md`](../backend/README.md#configuration).

| Variable | Default | Purpose |
|---|---|---|
| `LOGICLENS_ENGINE` | `auto` | Recognition engine: `auto`, `yolo`, `claude`, `hybrid` or `stub` |
| `LOGICLENS_YOLO_ONNX` | not set | Path to the detector, e.g. `ml/models/logiclens-yolov8n.onnx` |
| `ANTHROPIC_API_KEY` | not set | Turns on Claude vision, explain and chat |
| `LOGICLENS_API_KEYS` | not set (open) | Comma-separated keys that clients send in `X-API-Key` |
| `REDIS_URL` | not set (in-memory) | Shared rate limits across workers |
| `LOGICLENS_CORS_ORIGINS` | `http://localhost:5173` | Allowed browser origins |
| `LOGICLENS_OCR` / `LOGICLENS_TESSERACT_CMD` | `true` / `tesseract` | Operand OCR |
| `LOGICLENS_MAX_UPLOAD_MB` | `8` | Upload cap |
| `LOGICLENS_DOCS` | `false` | Serves the OpenAPI docs at `/docs` |

Docker Compose sets `LOGICLENS_YOLO_ONNX` and `REDIS_URL` for you.
