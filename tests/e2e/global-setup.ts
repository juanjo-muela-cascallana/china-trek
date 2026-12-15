import { sql } from './admin'

export default function globalSetup() {
  const rows = sql('select invite_code from public.groups order by created_at limit 1') as { invite_code: string }[]
  process.env.E2E_INVITE = rows[0].invite_code
}
