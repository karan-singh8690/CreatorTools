# Deploy CreatorTools

## Vercel app with the downloader on Render

The universal downloader runs as a separate Python service because Vercel does
not run this app's long-lived yt-dlp server. The UI connects directly to the
downloader so large media responses do not pass through a Vercel function.

1. Create a Render Blueprint from this repository and set its Blueprint file
   path to `mini-services/universal-downloader/render.yaml`. Set
   `DOWNLOADER_ALLOWED_ORIGINS` to the exact Vercel origin(s), for example
   `https://your-project.vercel.app` (comma-separated for multiple origins).
   Redeploy after setting it.
2. In your existing Vercel project, set:
   - `NEXT_PUBLIC_UNIVERSAL_DOWNLOADER_URL` to the Render service origin, with
     no `/api` suffix (for example `https://creatortools-universal-downloader.onrender.com`).
   - `NEXT_PUBLIC_SITE_URL` to the Vercel app's public origin.
3. Redeploy the existing Vercel project so the public downloader URL is
   included in its client bundle.

**Important:** this enables the video downloader only. The existing PDF
processing APIs use Ghostscript, Tesseract, Poppler, qpdf, and local
file/database storage; those features are not Vercel-compatible in their
current form and need a separate migration to external processing/storage.

## Deploy the full app on Docker (Render recommended)

CreatorTools' PDF features require system binaries (Ghostscript, Tesseract OCR,
Poppler, qpdf), so the full app still needs a container platform.

## Quick deploy (Render.com — recommended)

1. **Push the `deploy` branch to GitHub** (already done if you're reading this).

2. Go to **https://render.com** → New → **Web Service** → connect your GitHub
   repo `karan-singh8690/CreatorTools`.

3. Render auto-detects `render.yaml`. Click **Apply**.

4. Set the environment variable `NEXT_PUBLIC_SITE_URL` to your Render URL
   (e.g. `https://creatortools.onrender.com`) after the first deploy, then
   redeploy.

5. Done. The app runs on a persistent disk (SQLite + uploads survive
   redeploy).

**Cost**: ~$7/month (Render Starter: 512 MB RAM, 1 GB disk).

## Alternative: Railway.app

1. Go to **https://railway.app** → New Project → deploy from GitHub repo.
2. Railway detects the `Dockerfile` automatically.
3. Add a persistent volume: mount `/app/db` (and optionally `/app/uploads`).
4. Set `DATABASE_URL=file:/app/db/custom.db` and `NEXT_PUBLIC_SITE_URL`.

## Alternative: Fly.io / any Docker host

```bash
docker build -t creatortools .
docker run -p 3000:3000 \
  -v creatortools-data:/app/db \
  -e NEXT_PUBLIC_SITE_URL=https://your-domain \
  creatortools
```

## Vercel limitations

The PDF and file APIs shell out to or rely on:

| Binary | Purpose |
|--------|---------|
| `gs` (Ghostscript) | PDF/A-2b/3 conversion, smart compression |
| `tesseract` | OCR (searchable PDF) |
| `pdftoppm` / `pdfinfo` / `pdftotext` / `pdfimages` (Poppler) | Page rendering, text/bbox extraction, image analysis |
| `qpdf` | PDF optimization, repair |

Vercel functions do not provide these system binaries or persistent local
storage. The downloader is configured as an external service above, but this
does not migrate the existing PDF APIs.

## Environment variables

| Var | Required | Default | Notes |
|-----|----------|---------|-------|
| `DATABASE_URL` | Yes | `file:/app/db/custom.db` | SQLite path. Use a persistent volume in production. |
| `NEXT_PUBLIC_SITE_URL` | Yes | — | Your deployed URL (for SEO/sitemap/canonical). |
| `NEXT_PUBLIC_UNIVERSAL_DOWNLOADER_URL` | Vercel only | — | Public Render downloader origin; no `/api` suffix. |
| `NODE_ENV` | — | `production` | Set automatically in Docker. |
| `UNIVERSAL_DOWNLOADER_URL` | — | `http://127.0.0.1:8766` | Server-side downloader proxy URL for local/Docker use. |
| `DOWNLOADER_ALLOWED_ORIGINS` | Render downloader | — | Exact Vercel origin(s), comma-separated. |

## First run

The Docker `CMD` runs `prisma db push` on every startup, which creates the
SQLite database (if it doesn't exist) and applies the schema, then starts the
private yt-dlp downloader service with the app. No manual migration step needed.

## Local video downloader development

The downloader UI is available alongside the Next.js app. In one terminal,
create a Python virtual environment and start its backend:

```bash
python3 -m venv .venv-downloader
.venv-downloader/bin/pip install -r mini-services/universal-downloader/requirements.txt
PATH="$PWD/.venv-downloader/bin:$PATH" bun run dev:universal-downloader
```

In another terminal, run `bun run dev`. Only download videos you own or are
authorized to use.

## Health check

`GET /` returns HTTP 200 — use this as your health check path.
