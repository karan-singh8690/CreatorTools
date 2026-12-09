/**
 * Database-backed job store for async cleanup jobs.
 *
 * Previously jobs were JSON files on local disk — which works in dev and
 * Docker but NOT on Vercel serverless, where /tmp is per-instance and each
 * poll may hit a different instance. This implementation persists job state
 * in Postgres/SQLite via Prisma so /api/cleanup/status and
 * /api/cleanup/download can read it from any instance.
 *
 * Binary output files still live on disk in dev; on Vercel the output is
 * uploaded to Vercel Blob (see runCleanup) and `outputPath` holds the blob
 * URL, which `retrieveFile` (src/lib/file-storage.ts) can fetch.
 *
 * Jobs auto-expire after 30 minutes to honor the security requirement:
 * "Delete uploaded files automatically. Never store PDFs permanently."
 */
import { promises as fs } from 'fs';
import path from 'path';
import { db } from '@/lib/db';
import { isDbAvailable, isPrismaInitError } from '@/lib/db';
import { ProgressStage } from './types';
import { rmrf } from './utils';

export interface CleanupJob {
  id: string;
  createdAt: number;
  stage: ProgressStage;
  message: string;
  currentPage?: number;
  totalPages?: number;
  percent: number;
  originalPath?: string;
  originalName: string;
  originalSizeBytes: number;
  outputPath?: string;
  outputName?: string;
  outputSizeBytes?: number;
  error?: string;
  resultUrl?: string;
  sessionId?: string;
}

const TTL_MS = 30 * 60 * 1000; // 30 minutes

interface JobRow {
  id: string
  createdAt: Date
  stage: string
  message: string
  percent: number
  currentPage: number | null
  totalPages: number | null
  originalName: string
  originalSizeBytes: number
  originalPath: string | null
  outputPath: string | null
  outputName: string | null
  outputSizeBytes: number | null
  error: string | null
  resultUrl: string | null
  sessionId: string | null
}

function rowToJob(row: JobRow): CleanupJob {
  return {
    id: row.id,
    createdAt: row.createdAt.getTime(),
    stage: row.stage as ProgressStage,
    message: row.message,
    currentPage: row.currentPage ?? undefined,
    totalPages: row.totalPages ?? undefined,
    percent: row.percent,
    originalPath: row.originalPath ?? undefined,
    originalName: row.originalName,
    originalSizeBytes: row.originalSizeBytes,
    outputPath: row.outputPath ?? undefined,
    outputName: row.outputName ?? undefined,
    outputSizeBytes: row.outputSizeBytes ?? undefined,
    error: row.error ?? undefined,
    resultUrl: row.resultUrl ?? undefined,
    sessionId: row.sessionId ?? undefined,
  }
}

/** Read a job from the database. Returns undefined if missing/expired. */
export async function getJob(id: string): Promise<CleanupJob | undefined> {
  if (!isDbAvailable()) return undefined
  try {
    const row = await db.cleanupJob.findUnique({ where: { id } })
    if (!row) return undefined
    if (Date.now() - row.createdAt.getTime() > TTL_MS) {
      void cleanupJob(row.id)
      return undefined
    }
    return rowToJob(row)
  } catch (err) {
    if (!isPrismaInitError(err)) {
      console.error('[cleanup-job-store] getJob failed:', err)
    }
    return undefined
  }
}

export async function createJob(
  originalName: string,
  originalSizeBytes: number,
  sessionId?: string
): Promise<CleanupJob> {
  const id = `cln-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  if (!isDbAvailable()) {
    // Fallback (no DATABASE_URL): ephemeral in-memory descriptor so dev
    // without a DB still gets an immediate, coherent error later.
    return {
      id,
      createdAt: Date.now(),
      stage: 'queued',
      message: 'Queued for processing',
      percent: 0,
      originalName,
      originalSizeBytes,
      sessionId,
    }
  }
  await db.cleanupJob.create({
    data: {
      id,
      originalName,
      originalSizeBytes,
      message: 'Queued for processing',
      stage: 'queued',
      sessionId: sessionId ?? null,
    },
  })
  const job: CleanupJob = {
    id,
    createdAt: Date.now(),
    stage: 'queued',
    message: 'Queued for processing',
    percent: 0,
    originalName,
    originalSizeBytes,
    sessionId,
  }
  return job
}

/** Update a job by merging a patch and persisting. */
export async function updateJob(id: string, patch: Partial<CleanupJob>): Promise<void> {
  if (!isDbAvailable()) return
  const data: Record<string, unknown> = {}
  if (patch.stage !== undefined) data.stage = patch.stage
  if (patch.message !== undefined) data.message = patch.message
  if (patch.currentPage !== undefined) data.currentPage = patch.currentPage
  if (patch.totalPages !== undefined) data.totalPages = patch.totalPages
  if (patch.percent !== undefined) data.percent = patch.percent
  if (patch.originalPath !== undefined) data.originalPath = patch.originalPath
  if (patch.outputPath !== undefined) data.outputPath = patch.outputPath
  if (patch.outputName !== undefined) data.outputName = patch.outputName
  if (patch.outputSizeBytes !== undefined) data.outputSizeBytes = patch.outputSizeBytes
  if (patch.error !== undefined) data.error = patch.error
  if (patch.resultUrl !== undefined) data.resultUrl = patch.resultUrl
  if (Object.keys(data).length === 0) return
  try {
    await db.cleanupJob.update({ where: { id }, data })
  } catch {
    /* ignore write errors (job may have been swept) */
  }
}

/** Update progress fields and persist. */
export async function updateProgress(
  id: string,
  p: { stage: ProgressStage; message: string; currentPage?: number; totalPages?: number; percent: number }
): Promise<void> {
  await updateJob(id, {
    stage: p.stage,
    message: p.message,
    currentPage: p.currentPage,
    totalPages: p.totalPages,
    percent: Math.max(0, Math.min(100, p.percent)),
  })
}

/** Delete the job and its local files immediately (blob output is left to TTL). */
export async function cleanupJob(id: string): Promise<void> {
  const job = await getJob(id)
  if (job) {
    if (job.originalPath && !job.originalPath.startsWith('http')) {
      await rmrf(path.dirname(job.originalPath))
    }
    if (job.outputPath && job.outputPath !== job.originalPath && !job.outputPath.startsWith('http')) {
      try {
        await fs.unlink(job.outputPath)
      } catch {
        /* ignore */
      }
    }
  }
  try {
    if (isDbAvailable()) {
      await db.cleanupJob.delete({ where: { id } })
    }
  } catch {
    /* ignore */
  }
}

/** Periodic sweep of expired jobs. */
export async function sweepExpired(): Promise<void> {
  if (!isDbAvailable()) return
  try {
    const cutoff = new Date(Date.now() - TTL_MS)
    await db.cleanupJob.deleteMany({ where: { createdAt: { lt: cutoff } } })
  } catch {
    /* ignore */
  }
}

export async function jobToStatus(job: CleanupJob) {
  return {
    ok: true,
    jobId: job.id,
    stage: job.stage,
    message: job.message,
    currentPage: job.currentPage,
    totalPages: job.totalPages,
    percent: job.percent,
    resultUrl: job.resultUrl,
    error: job.error,
    outputFileName: job.outputName,
    outputSizeBytes: job.outputSizeBytes,
    originalSizeBytes: job.originalSizeBytes,
    reductionPercent:
      job.outputSizeBytes && job.originalSizeBytes
        ? Math.round((1 - job.outputSizeBytes / job.originalSizeBytes) * 100)
        : undefined,
  }
}

import { fileSize as _fileSize } from './rebuild';
export const fileSize = _fileSize;
