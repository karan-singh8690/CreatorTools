#!/usr/bin/env node
/**
 * Picks the correct Prisma schema based on DATABASE_URL and generates the client.
 *
 * - DATABASE_URL starts with "file:"  -> prisma/schema.prisma            (SQLite, local dev)
 * - anything else (postgres:// etc.)  -> prisma/schema.postgres.prisma   (Vercel + Neon)
 *
 * This lets the same codebase run on SQLite locally and PostgreSQL on Vercel,
 * because the Prisma client is generated per environment from the matching schema.
 */
import { execSync } from 'child_process'

const url = process.env.DATABASE_URL || ''

let schema = 'prisma/schema.prisma'
if (url && !url.startsWith('file:')) {
  schema = 'prisma/schema.postgres.prisma'
}

console.log(`[prisma-generate] DATABASE_URL=${url ? url.split(':')[0] + '://...' : '(not set)'} -> using ${schema}`)
execSync(`npx prisma generate --schema ${schema}`, { stdio: 'inherit' })
