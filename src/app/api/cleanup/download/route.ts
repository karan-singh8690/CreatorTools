import { NextRequest, NextResponse } from 'next/server';
import { getJob, cleanupJob } from '@/lib/pdf-cleanup/job-store';
import { retrieveFile } from '@/lib/file-storage';
import { getSessionId } from '@/lib/session';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const jobId = req.nextUrl.searchParams.get('jobId');
  if (!jobId) {
    return NextResponse.json({ ok: false, error: 'Missing jobId.' }, { status: 400 });
  }
  const job = await getJob(jobId);
  if (!job) {
    return NextResponse.json(
      { ok: false, error: 'Job not found or expired.' },
      { status: 404 }
    );
  }
  // Privacy: only the visitor session that created the job may download it.
  const visitorSessionId = getSessionId(req);
  if (job.sessionId && job.sessionId !== visitorSessionId) {
    return NextResponse.json({ ok: false, error: 'Job not found or expired.' }, { status: 404 });
  }
  if (job.stage !== 'complete' || !job.outputPath) {
    return NextResponse.json(
      { ok: false, error: 'Job not complete.', stage: job.stage },
      { status: 409 }
    );
  }
  try {
    // outputPath is either a local disk path (dev) or a Vercel Blob URL
    // (production) — retrieveFile handles both transparently.
    const buf = await retrieveFile(job.outputPath);
    const name = job.outputName || 'cleaned.pdf';
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(name)}"`,
        'Content-Length': String(buf.length),
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Output file missing.' }, { status: 410 });
  }
}

// Allow manual cleanup via DELETE
export async function DELETE(req: NextRequest) {
  const jobId = req.nextUrl.searchParams.get('jobId');
  if (!jobId) return NextResponse.json({ ok: false, error: 'Missing jobId.' }, { status: 400 });
  await cleanupJob(jobId);
  return NextResponse.json({ ok: true });
}

