import { sql } from './admin'

export default function globalTeardown() {
  // remove throw-away e2e users (cascade deletes profiles + progress)
  sql("delete from auth.users where email like 'e2e-%@china-trek.dev'")
}
