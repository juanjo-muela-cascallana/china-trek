import { createClient } from '@supabase/supabase-js'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './config'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'china-trek-auth' },
})

export interface Profile {
  id: string
  display_name: string
  avatar: string
  group_id: string | null
  daily_goal: number
}

/** Reject after ms, so a slow network never freezes the UI. */
export function withTimeout<T>(p: PromiseLike<T>, ms = 12000, what = 'request'): Promise<T> {
  return Promise.race([
    Promise.resolve(p),
    new Promise<T>((_, rej) => setTimeout(() => rej(new Error(`${what} timed out – check your connection`)), ms)),
  ])
}
