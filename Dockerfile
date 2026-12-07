# ─── Builder stage ───────────────────────────────────────────────────────────
FROM node:20-slim AS builder

# Install bun (for fast install) + build deps for sharp
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl ca-certificates python3 make g++ \
    && curl -fsSL https://bun.sh/install | bash \
    && rm -rf /var/lib/apt/lists/*
ENV PATH="/root/.bun/bin:${PATH}"

WORKDIR /app

# Install deps (postinstall runs prisma generate)
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Copy source
COPY . .

# Build the Next.js standalone output
RUN bun run build

# ─── Runtime stage ───────────────────────────────────────────────────────────
FROM node:20-slim AS runner

# Install ALL system tools the PDF cleanup/OCR/PDF-A features need.
# These are NOT available on Vercel — this Docker image is required.
RUN apt-get update && apt-get install -y --no-install-recommends \
    ghostscript \
    tesseract-ocr \
    poppler-utils \
    qpdf \
    python3 \
    python3-venv \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy standalone build output
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# Copy prisma schema + generated client (for db:push on startup)
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/node_modules/prisma ./node_modules/prisma
COPY mini-services/universal-downloader ./mini-services/universal-downloader
COPY scripts/start-app-with-downloader.sh ./scripts/start-app-with-downloader.sh

RUN python3 -m venv /opt/universal-downloader \
    && /opt/universal-downloader/bin/pip install --no-cache-dir -r mini-services/universal-downloader/requirements.txt

# Create runtime directories
RUN mkdir -p /app/db /app/uploads /app/uploads/cleanup

# Environment
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV DATABASE_URL=file:/app/db/custom.db
ENV DOWNLOADER_PYTHON=/opt/universal-downloader/bin/python

EXPOSE 3000

# Run Prisma setup and start both the app and its private downloader service.
CMD ["sh", "-c", "npx prisma db push --skip-generate && sh scripts/start-app-with-downloader.sh"]
