/**
 * OCR: Tesseract binary (fast path) with a pure-JS tesseract.js fallback.
 *
 * The binary path asks the `tesseract` CLI to emit a searchable PDF
 * directly (image + invisible text layer). The tesseract.js fallback
 * (used on Vercel, where no CLI exists) recognizes the image in-process,
 * then builds the same searchable PDF via our pdf-lib overlay builder
 * (`buildSearchablePdfWithOriginalText`), which the raster pipeline already
 * uses for lossless text overlays.
 */
import path from 'path';
import { promises as fs } from 'fs';
import { run, hasBinary } from './utils';
import type { WordBox } from './detect';

export interface OcrPageResult {
  searchablePdfPath: string;
  textPath: string;
}

// ─── Fast path: tesseract CLI ───────────────────────────────────────────────

async function ocrImageToPdfCli(
  imageFile: string,
  outDir: string,
  page: number,
  lang: string
): Promise<OcrPageResult> {
  const base = path.join(outDir, `ocr-${String(page).padStart(4, '0')}`);
  // tesseract writes base.pdf and base.txt
  await run('tesseract', [imageFile, base, '-l', lang, 'pdf', 'txt'], {
    timeoutMs: 120_000,
  });
  return {
    searchablePdfPath: `${base}.pdf`,
    textPath: `${base}.txt`,
  };
}

// ─── Fallback: tesseract.js (WASM, no system binary) ────────────────────────

type TessWord = { text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }

type TessWorker = {
  recognize: (
    img: string,
    opts: Record<string, unknown>,
    output: Record<string, boolean>
  ) => Promise<{ data: { text: string; blocks?: unknown[] } }>
  terminate: () => Promise<unknown>
}

// One shared worker per process (wasm + traineddata are expensive to load).
const workerGlobal = globalThis as unknown as { __tessWorker?: Promise<TessWorker> }

async function getTessWorker(): Promise<TessWorker> {
  if (!workerGlobal.__tessWorker) {
    workerGlobal.__tessWorker = (async () => {
      const { createWorker } = await import('tesseract.js')
      // Language data: local dir when provided (offline / preloaded),
      // otherwise tesseract.js downloads from its CDN on first use (works
      // on Vercel, which has unrestricted egress).
      const localDir = process.env.TESSDATA_LOCAL_DIR
      const opts: Record<string, unknown> = {
        cachePath: path.join('/tmp', 'tessdata'),
        logger: () => {
          /* keep the worker quiet */
        },
      }
      if (localDir) opts.langPath = localDir
      return (await createWorker('eng', 1, opts)) as unknown as TessWorker
    })().catch((err) => {
      // Reset so the next request can retry (e.g. transient CDN failure).
      workerGlobal.__tessWorker = undefined
      throw err
    })
  }
  return workerGlobal.__tessWorker
}

/**
 * Recognize one image with tesseract.js and build a searchable PDF page
 * from the returned word boxes (invisible-text overlay over the image).
 */
async function ocrImageToPdfJs(
  imageFile: string,
  outDir: string,
  page: number,
  dpi: number
): Promise<OcrPageResult> {
  const worker = await getTessWorker()
  // Request block output — tesseract.js nests word boxes inside
  // blocks → paragraphs → lines → words (there is no flat words array).
  const { data } = await worker.recognize(imageFile, {}, { blocks: true, text: true })

  const base = path.join(outDir, `ocr-${String(page).padStart(4, '0')}`)
  const txtPath = `${base}.txt`
  await fs.writeFile(txtPath, data.text || '')

  const words: TessWord[] = []
  const blocks = (data.blocks || []) as Array<{
    paragraphs?: Array<{ lines?: Array<{ words?: TessWord[] }> }>
  }>
  for (const b of blocks) {
    for (const p of b.paragraphs || []) {
      for (const l of p.lines || []) {
        for (const w of l.words || []) words.push(w)
      }
    }
  }

  // Convert pixel word boxes → PDF points (top-left origin), matching the
  // WordBox convention used by the pdftotext path.
  const scale = 72 / Math.max(1, dpi) // px → pt
  const wordBoxes: WordBox[] = words
    .filter((w) => w.text && w.text.trim())
    .map((w) => ({
      text: w.text,
      xMin: w.bbox.x0 * scale,
      yMin: w.bbox.y0 * scale,
      xMax: w.bbox.x1 * scale,
      yMax: w.bbox.y1 * scale,
    }))

  // Page size in points from the image's pixel size at this DPI.
  const sharp = (await import('sharp')).default
  const meta = await sharp(imageFile).metadata()
  const pageWidthPts = (meta.width ?? 595) * scale
  const pageHeightPts = (meta.height ?? 842) * scale

  const { buildSearchablePdfWithOriginalText } = await import('./rebuild')
  await buildSearchablePdfWithOriginalText(
    [
      {
        imagePath: imageFile,
        pageWidthPts,
        pageHeightPts,
        words: wordBoxes,
        pageNumber: page,
      },
    ],
    `${base}.pdf`,
    'balanced',
    []
  )
  return { searchablePdfPath: `${base}.pdf`, textPath: txtPath }
}

// ─── Shared API ──────────────────────────────────────────────────────────────

/** OCR a single PNG/JPEG to a searchable PDF + sidecar .txt. */
export async function ocrImageToPdf(
  imageFile: string,
  outDir: string,
  page: number,
  lang = 'eng',
  dpi = 200
): Promise<OcrPageResult> {
  if (await hasBinary('tesseract')) {
    return ocrImageToPdfCli(imageFile, outDir, page, lang)
  }
  return ocrImageToPdfJs(imageFile, outDir, page, dpi)
}

/** OCR every page image to individual searchable PDFs (parallel, bounded). */
export async function ocrPages(
  imageFiles: string[],
  outDir: string,
  lang = 'eng',
  concurrency = 3,
  onProgress?: (done: number, total: number) => void,
  dpi = 200
): Promise<OcrPageResult[]> {
  const results: OcrPageResult[] = new Array(imageFiles.length);
  let done = 0;
  let idx = 0;

  async function worker() {
    while (true) {
      const i = idx++;
      if (i >= imageFiles.length) break;
      try {
        results[i] = await ocrImageToPdf(imageFiles[i], outDir, i + 1, lang, dpi);
      } catch {
        // Fallback: produce an empty text file + skip OCR for this page.
        const txtPath = path.join(outDir, `ocr-${String(i + 1).padStart(4, '0')}.txt`);
        await fs.writeFile(txtPath, '');
        results[i] = { searchablePdfPath: '', textPath: txtPath };
      }
      done++;
      onProgress?.(done, imageFiles.length);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, imageFiles.length) }, worker));
  return results;
}
