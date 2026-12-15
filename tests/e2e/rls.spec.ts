import { expect, test } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../../src/lib/config'
import { sql } from './admin'
import { PASSWORD, e2eEmail } from './helpers'

test('RLS: other groups and other users are invisible / read-only', async () => {
  const otherCode = `E2E-OTHER-${Date.now()}`
  sql(`insert into public.groups (name, invite_code) values ('E2E other group', '${otherCode}')`)
  const mk = () => createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } })

  // member of the real group
  const a = mk()
  const ea = e2eEmail('rls-a')
  expect((await a.auth.signUp({ email: ea, password: PASSWORD })).error).toBeNull()
  expect((await a.rpc('join_group', { code: process.env.E2E_INVITE, p_display_name: 'E2E RLS A' })).error).toBeNull()
  const aId = (await a.auth.getUser()).data.user!.id
  await a.from('daily_activity').upsert({ user_id: aId, day: '2027-01-01', xp: 10 })

  // stranger in another group
  const x = mk()
  expect((await x.auth.signUp({ email: e2eEmail('rls-x'), password: PASSWORD })).error).toBeNull()
  expect((await x.rpc('join_group', { code: otherCode, p_display_name: 'E2E Stranger' })).error).toBeNull()
  const xId = (await x.auth.getUser()).data.user!.id

  const prof = await x.from('profiles').select('id')
  expect(prof.data!.map((r) => r.id)).toEqual([xId])
  expect((await x.from('daily_activity').select('*').eq('user_id', aId)).data).toEqual([])
  expect((await x.from('groups').select('invite_code')).data!.map((g) => g.invite_code)).toEqual([otherCode])

  // can't write someone else's rows
  const bad = await x.from('item_progress').insert({ user_id: aId, item_id: 'u01-01' })
  expect(bad.error).not.toBeNull()
  // can't move yourself into another group without the code
  const move = await x.from('profiles').update({ group_id: null }).eq('id', xId)
  expect(move.error).not.toBeNull()
  // can't read reports
  expect((await x.from('reports').select('*')).error).not.toBeNull()
  // no group without a valid code
  const y = mk()
  await y.auth.signUp({ email: e2eEmail('rls-y'), password: PASSWORD })
  expect((await y.rpc('join_group', { code: 'WRONG', p_display_name: 'nope' })).error?.message).toContain('invalid invite code')
  expect((await y.from('profiles').select('id')).data).toEqual([])
  // anon sees nothing
  const anon = mk()
  expect((await anon.from('profiles').select('id')).data ?? []).toEqual([])
  expect((await anon.rpc('check_invite', { code: process.env.E2E_INVITE })).data).toBe(true)

  sql(`delete from public.profiles where group_id in (select id from public.groups where invite_code = '${otherCode}'); delete from public.groups where invite_code = '${otherCode}'`)
})
