/**
 * Utilities: temp working dir, filename sanitization, safe child-process
 * spawning, and PDF page rendering via Poppler (pdftoppm) + sharp.
 *
 * Vercel-compatible fallbacks: when the Poppler binaries are unavailable
 * (Vercel serverless has no system packages), getPdfInfo and renderPagesToPng
 * fall back to pure-JS implementations — pdfjs-dist for structure/metadata +
 * @napi-rs/canvas for rasterization. This keeps the whole cleanup pipeline
 * runnable on Vercel without Docker.
 */
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { execFile } from 'child_process';
import { promisify } from 'util';
import sharp from 'sharp';

const execFileP = promisify(execFile);

// On Vercel the only writable directory is /tmp. On other platforms (local
// dev, Docker, Render) we use the project-relative uploads/ dir so files
// persist. Detect Vercel via the VERCEL env var (set automatically).
const IS_VERCEL = process.env.VERCEL === '1';
const TMP_ROOT = path.join(os.tmpdir(), 'creatortools-cleanup');
const JOBS_ROOT = IS_VERCEL
  ? path.join(os.tmpdir(), 'creatortools-cleanup', 'jobs')
  : path.join(process.cwd(), 'uploads', 'cleanup');

export async function ensureDirs() {
  await fs.mkdir(TMP_ROOT, { recursive: true });
  await fs.mkdir(JOBS_ROOT, { recursive: true });
}

/** Create a unique temp job dir; caller must clean it up. */
export async function createJobDir(prefix = 'job'): Promise<string> {
  await ensureDirs();
  const dir = path.join(TMP_ROOT, `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

export async function rmrf(p: string) {
  try {
    await fs.rm(p, { recursive: true, force: true });
  } catch {
    /* ignore */
  }
}

/** Sanitize a user-supplied filename into something safe to store/serve. */
export function sanitizeFilename(name: string): string {
  const base = path.basename(name || 'document.pdf');
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 180);
}

/** Persist an uploaded PDF to the job dir, return the local path. */
export async function saveUpload(buf: Buffer, originalName: string, jobDir: string): Promise<string> {
  const safe = sanitizeFilename(originalName).replace(/\.pdf$/i, '') || 'document';
  const dest = path.join(jobDir, `${safe}.pdf`);
  await fs.writeFile(dest, buf);
  return dest;
}

export interface ExecResult {
  stdout: string;
  stderr: string;
  code: number;
}

/** Run a child process with a hard timeout; rejects on non-zero exit. */
export async function run(
  cmd: string,
  args: string[],
  opts: { timeoutMs?: number; cwd?: string } = {}
): Promise<ExecResult> {
  const timeoutMs = opts.timeoutMs ?? 120_000;
  try {
    const { stdout, stderr } = await execFileP(cmd, args, {
      cwd: opts.cwd,
      timeout: timeoutMs,
      maxBuffer: 50 * 1024 * 1024,
      env: { ...process.env, OMP_NUM_THREADS: '2' },
    });
    return { stdout: stdout.toString(), stderr: stderr.toString(), code: 0 };
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; code?: number; signal?: string; message: string };
    const code = typeof e.code === 'number' ? e.code : -1;
    const msg = `Command '${cmd}' failed (code ${code}, signal ${e.signal ?? 'n/a'}): ${e.message}`;
    const er: ExecResult = {
      stdout: e.stdout?.toString() ?? '',
      stderr: e.stderr?.toString() ?? msg,
      code,
    };
    throw Object.assign(new Error(msg), { result: er });
  }
}

// ─── PDF page rendering ──────────────────────────────────────────────────────

/** Get page count + page sizes using pdfinfo (fast). */
export interface PdfInfo {
  pageCount: number;
  encrypted: boolean;
  pageSize: { width: number; height: number } | null;
  fileSize: number;
}

export async function getPdfInfo(file: string): Promise<PdfInfo> {
  // Fast path: Poppler's pdfinfo, when available.
  if (await hasBinary('pdfinfo')) {
    const { stdout } = await run('pdfinfo', [file]);
    const lines = stdout.split('\n');
    const get = (k: string) => lines.find((l) => l.startsWith(k))?.split(':').slice(1).join(':').trim();
    const pageCount = parseInt(get('Pages') ?? '0', 10) || 0;
    const encrypted = (get('Encrypted') ?? '').toLowerCase().includes('yes');
    let pageSize: { width: number; height: number } | null = null;
    const sizeStr = get('Page size');
    if (sizeStr) {
      const m = sizeStr.match(/([\d.]+)\s*x\s*([\d.]+)/);
      if (m) pageSize = { width: parseFloat(m[1]), height: parseFloat(m[2]) };
    }
    const stat = await fs.stat(file);
    return { pageCount, encrypted, pageSize, fileSize: stat.size };
  }
  return getPdfInfoJs(file);
}

/** Pure-JS pdfinfo replacement using pdfjs-dist (Vercel). */
async function getPdfInfoJs(file: string): Promise<PdfInfo> {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const data = new Uint8Array(await fs.readFile(file))
  const loadingTask = pdfjsLib.getDocument({ data, useSystemFonts: true })
  const doc = await loadingTask.promise
  let encrypted = false
  try {
    const meta = await doc.getMetadata()
    encrypted = Boolean((meta.info as { IsEncrypted?: boolean })?.IsEncrypted)
  } catch {
    encrypted = false
  }
  let pageSize: { width: number; height: number } | null = null
  try {
    const page = await doc.getPage(1)
    const vp = page.getViewport({ scale: 1 })
    pageSize = { width: vp.width, height: vp.height }
  } catch {
    /* leave null */
  }
  const pageCount = doc.numPages
  await loadingTask.destroy()
  const stat = await fs.stat(file)
  return { pageCount, encrypted, pageSize, fileSize: stat.size }
}

/**
 * Render a range of PDF pages to PNG using Poppler's pdftoppm.
 * Returns the list of generated PNG file paths (sorted by page).
 */
export async function renderPagesToPng(
  file: string,
  outDir: string,
  opts: { dpi?: number; first?: number; last?: number; prefix?: string } = {}
): Promise<string[]> {
  const dpi = opts.dpi ?? 200;
  const first = opts.first ?? 1;
  const last = opts.last ?? 0; // 0 = all
  const prefix = opts.prefix ?? 'page';
  // Fast path: Poppler's pdftoppm (local dev / Docker).
  if (await hasBinary('pdftoppm')) {
    const outPrefix = path.join(outDir, prefix);
    const args = ['-png', '-r', String(dpi), '-f', String(first)];
    if (last > 0) args.push('-l', String(last));
    args.push(file, outPrefix);
    await run('pdftoppm', args, { timeoutMs: 180_000 });
    return await listSortedPngs(outDir, prefix);
  }
  return renderPagesToPngJs(file, outDir, { ...opts, dpi, first, last, prefix });
}

async function listSortedPngs(outDir: string, prefix: string): Promise<string[]> {
  // pdftoppm names files page-1.png .. page-10.png (zero-padded to max width)
  const entries = await fs.readdir(outDir);
  return sortPngEntries(prefix, entries).map((f) => path.join(outDir, f));
}

function sortPngEntries(prefix: string, entries: string[]): string[] {
  return entries
    .filter((f) => f.startsWith(prefix + '-') && f.endsWith('.png'))
    .sort((a, b) => {
      const na = parseInt(a.match(/-(\d+)\.png$/)?.[1] ?? '0', 10);
      const nb = parseInt(b.match(/-(\d+)\.png$/)?.[1] ?? '0', 10);
      return na - nb;
    });
}

/** Pure-JS pdftoppm replacement: pdfjs-dist + @napi-rs/canvas (Vercel). */
async function renderPagesToPngJs(
  file: string,
  outDir: string,
  opts: { dpi: number; first: number; last: number; prefix: string }
): Promise<string[]> {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const { createCanvas } = await import('@napi-rs/canvas')
  const data = new Uint8Array(await fs.readFile(file))
  const loadingTask = pdfjsLib.getDocument({ data, useSystemFonts: true })
  const doc = await loadingTask.promise
  try {
    const scale = opts.dpi / 72
    const out: string[] = []
    const maxPad = String(doc.numPages).length
    for (let pageNum = opts.first; pageNum <= doc.numPages; pageNum++) {
      const page = await doc.getPage(pageNum)
      const viewport = page.getViewport({ scale })
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height))
      const ctx = canvas.getContext('2d')
      // Match pdftoppm: white background (PDFs may be transparent).
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({
        canvasContext: ctx as unknown as CanvasRenderingContext2D,
        viewport,
        canvas: canvas as unknown as HTMLCanvasElement,
      }).promise
      const outPath = path.join(outDir, `${opts.prefix}-${String(pageNum).padStart(maxPad, '0')}.png`)
      const png = await canvas.encode('png')
      await fs.writeFile(outPath, png)
      out.push(outPath)
      if (opts.last > 0 && pageNum >= opts.last) break
    }
    return out
  } finally {
    await loadingTask.destroy()
  }
}

/** Compute the average brightness (0..255) of an image, cheaply. */
export async function avgBrightness(pngFile: string): Promise<number> {
  const { data, info } = await sharp(pngFile)
    .resize(64, 64, { fit: 'inside' })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  for (let i = 0; i < data.length; i++) sum += data[i];
  return Math.round(sum / Math.max(1, data.length));
}

export async function imageSize(pngFile: string): Promise<{ width: number; height: number }> {
  const meta = await sharp(pngFile).metadata();
  return { width: meta.width ?? 0, height: meta.height ?? 0 };
}

const binaryCache = new Map<string, boolean>();

/**
 * Check whether a system binary is available on PATH. Returns true/false.
 * Results are cached per process (the `which` spawn is not free).
 */
export async function hasBinary(name: string): Promise<boolean> {
  const cached = binaryCache.get(name);
  if (cached !== undefined) return cached;
  let ok = false;
  try {
    await execFileP('which', [name], { timeout: 3000 });
    ok = true;
  } catch {
    ok = false;
  }
  binaryCache.set(name, ok);
  return ok;
}

/**
 * Compatibility no-op. The pipeline previously hard-failed on hosting
 * platforms without system binaries (Vercel). Every binary step now has a
 * pure-JS fallback (pdfjs rendering, tesseract.js OCR, pdf-lib rebuild), so
 * gs/qpdf/poppler are OPTIONAL accelerators: present → used for speed and
 * advanced steps (PDF/A, smart compression, linearize); absent → graceful
 * degradation. Kept so existing imports keep working.
 */
export async function assertSystemBinaries(): Promise<void> {
  /* intentionally empty — see comment above */
}
