// Test helpers that use the Supabase Management API token from .env (local only, never in CI).
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

export function sql(query: string): unknown[] {
  const out = execFileSync(resolve(process.cwd(), 'scripts/sql.sh'), ['-e', query], { encoding: 'utf8' })
  const body = out.slice(0, out.lastIndexOf('\nHTTP'))
  return JSON.parse(body)
}
