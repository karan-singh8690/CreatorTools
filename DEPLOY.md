# Vercel Deployment Guide (CreatorTools)

Is guide se **poora app sirf Vercel par** chalta hai — koi Railway/Render/Docker
ki zarurat NAHI hai. Video Downloader aur PDF Cleanup sab in-process chalte hain.

## 1. Kya Vercel par chalta hai (in fixes ke baad)

- PDF Upload (direct + chunked, 100MB tak) + saare pdf-lib tools (merge, split,
  rotate, watermark, bates, crop, sign, security, compress JS, etc.)
- **Clean Scan / Remove Background / Remove Watermark** — pure-JS pipeline
  (pdfjs + @napi-rs/canvas + tesseract.js + pdf-lib). System binaries ki
  zarurat nahi.
- **Terabox Player** — stateless signed sessions (lambda instances ke beech kaam karta hai)
- **Universal Video Downloader** — yt-dlp binary in-process spawn hota hai
  (install time par `scripts/setup-ytdlp.mjs` download karta hai, aur
  `outputFileTracingIncludes` usay lambda me bundle kar deta hai)
- QR Generator, AI Chat, Storage/Analytics

## 2. Environment Variables (Vercel → Project → Settings → Environment Variables)

| Variable | Value | Kaunsa |
|---|---|---|
| `DATABASE_URL` | Neon Postgres URL (`postgres://...`) | **Required** — SQLite Vercel par nahi chalta |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob store token | **Required** — PDF file storage ke liye |
| `TERABOX_SESSION_SECRET` | koi lamba random string | Recommended — Terabox + Downloader tokens sign |
| `DOWNLOADER_SECRET` | koi lamba random string | Optional — Downloader tokens (default: TERABOX wala) |
| `NEXTAUTH_SECRET` | random string | Agar auth use karna ho |

### Database setup (Neon free tier)

1. https://neon.tech par account banao → New Project → connection string copy karo
2. Vercel me `DATABASE_URL` set karo (Neon URL)
3. Schema push karo (apne computer se):
   ```
   DATABASE_URL="postgres://..." npm run db:push:pg
   ```
   (`prisma/schema.postgres.prisma` automatically use hoga)

**Kaise kaam karta hai:** `postinstall` script (`scripts/postinstall.mjs`)
`DATABASE_URL` dekh kar schema choose karta hai —
`file:` se start ho to `schema.prisma` (SQLite, local dev),
warna `schema.postgres.prisma` (Postgres, Vercel). Ek codebase, dono platforms.

### File storage (Vercel Blob)

Vercel ka filesystem read-only hai (`/tmp` sirf temporary). Files **Vercel Blob**
me store hoti hain — Vercel → Storage → Create Blob Store → project connect karo,
`BLOB_READ_WRITE_TOKEN` Vercel khud set karega.

## 3. Special notes

### Video Downloader (in-process yt-dlp)

- Build/install par `scripts/setup-ytdlp.mjs` standalone yt-dlp binary
  (`bin/yt-dlp`, ~41MB) download karta hai — GitHub se direct asset fetch,
  rate-limit nahi hota. Download fail ho to downloader clear 503 deta hai
  (build kabhi nahi tootega).
- Vercel par lambi videos ke liye function 60s me complete hona chahiye
  (Hobby plan). Bahut badi files partial aa sakti hain.
- kuch sites (YouTube, Vimeo) datacenter IPs par login-wall laga sakti hain —
  ye site ki policy hai, deployment ki problem nahi.

### PDF Cleanup (clean-scan / remove-background / remove-watermark)

- Poora pipeline pure-JS fallbacks ke saath Vercel par chalta hai:
  - Page rendering: pdfjs-dist + @napi-rs/canvas
  - Text/word boxes: pdfjs-dist
  - OCR: tesseract.js (WASM; language data first use par CDN se aata hai)
  - PDF rebuild/repair: pdf-lib
- Local dev me agar system binaries (gs/tesseract/poppler/qpdf) installed
  hain to ve fast path use hote hain; Vercel par automatically JS path chalta hai.
- PDF/A conversion aur Ghostscript-based smart compression Vercel par
  best-effort hain (output normal PDF ban jata hai).
- Ek cleanup job `after()` me chalta hai (function response bhejne ke baad bhi
  zinda rehta hai Vercel waitUntil ke through), progress DB me persist hota hai.

## 4. Deploy steps summary

1. GitHub repo → Vercel import (already: `creator-tools-chi.vercel.app`)
2. Neon Postgres banao → `DATABASE_URL` set karo → `npm run db:push:pg` chalao
3. Vercel Blob store connect karo → `BLOB_READ_WRITE_TOKEN` auto-set
4. `TERABOX_SESSION_SECRET` set karo
5. Redeploy → Video Downloader, Terabox, Cleanup sab live

## 5. Local dev (sandbox / apne computer)

Local dev me kuch bhi change karne ki zarurat nahi:
- `DATABASE_URL=file:...` (SQLite) + `npm run db:push`
- Files `./uploads` folder me store hoti hain
- yt-dlp binary `./bin/yt-dlp` (setup script se download)
- Cleanup pipeline system binaries use karegi agar installed hain

## 6. Testing the JS-only pipeline locally

`scripts/test-cleanup-js.ts` ko restricted PATH ke saath chalao — ye Vercel
jaisa "no system binaries" environment simulate karta hai:
```
PATH="/tmp/fakebin" DATABASE_URL=file:... TESSDATA_LOCAL_DIR=./tessdata bun scripts/test-cleanup-js.ts input.pdf
```
