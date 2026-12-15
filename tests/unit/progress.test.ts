import { describe, expect, it } from 'vitest'
import { ProgressStore, type RemoteApi } from '../../src/lib/progress'
import { dayKey, streak, weekStart, addDays } from '../../src/lib/dates'

function memStorage() {
  const m = new Map<string, unknown>()
  return {
    get: async (k: string) => m.get(k),
    set: async (k: string, v: unknown) => void m.set(k, structuredClone(v)),
    del: async (k: string) => void m.delete(k),
  } as never
}

function fakeRemote() {
  const items = new Map<string, Record<string, unknown>>()
  const days = new Map<string, Record<string, unknown>>()
  const api: RemoteApi = {
    pullItems: async () => [...items.values()] as never,
    pullDays: async () => [...days.values()] as never,
    pushItems: async (rows) => rows.forEach((r) => items.set(r.item_id as string, r)),
    pushDays: async (rows) => rows.forEach((r) => days.set(r.day as string, r)),
    deleteItems: async () => items.clear(),
  }
  return { api, items, days }
}

describe('offline-first progress store', () => {
  it('persists locally and survives a reload', async () => {
    const storage = memStorage()
    const a = new ProgressStore('u1', null, storage)
    a.answer('u01-01', 'good')
    a.addActivity({ xp: 20, minutes: 5, items_learned: 3 })
    await new Promise((r) => setTimeout(r, 10))
    const b = new ProgressStore('u1', null, storage)
    await b.load()
    expect(b.cards['u01-01'].reps).toBe(1)
    expect(b.days[dayKey()].xp).toBe(20)
  })
  it('syncs to the remote and a second device sees the same progress', async () => {
    const r = fakeRemote()
    const a = new ProgressStore('u1', r.api, memStorage())
    a.answer('u01-01', 'good')
    a.addActivity({ xp: 12 })
    await a.sync()
    expect(a.pendingCount()).toBe(0)
    expect(r.items.size).toBe(1)
    const b = new ProgressStore('u1', r.api, memStorage())
    await b.load()
    await b.sync()
    expect(b.cards['u01-01'].reps).toBe(1)
    expect(b.days[dayKey()].xp).toBe(12)
  })
  it('newest last_seen wins when merging', () => {
    const s = new ProgressStore('u1', null, memStorage())
    s.cards = { x: { ease: 2.5, interval_days: 3, due_at: 0, reps: 2, lapses: 0, last_seen: 2000 } }
    s.mergeRemote([{ item_id: 'x', ease: 2.5, interval_days: 1, due_at: new Date(0).toISOString(), reps: 1, lapses: 0, last_seen: new Date(1000).toISOString() }], [])
    expect(s.cards.x.reps).toBe(2)
    expect(s.dirtyItems.has('x')).toBe(true)
    s.mergeRemote([{ item_id: 'x', ease: 2.5, interval_days: 9, due_at: new Date(0).toISOString(), reps: 4, lapses: 0, last_seen: new Date(5000).toISOString() }], [])
    expect(s.cards.x.reps).toBe(4)
  })
  it('day stats merge with max', () => {
    const s = new ProgressStore('u1', null, memStorage())
    s.days = { '2027-01-01': { xp: 30, minutes: 3, items_learned: 5 } }
    s.mergeRemote([], [{ day: '2027-01-01', xp: 50, minutes: 2, items_learned: 5 }])
    expect(s.days['2027-01-01']).toEqual({ xp: 50, minutes: 3, items_learned: 5 })
  })
  it('keeps changes when the network fails', async () => {
    const r = fakeRemote()
    r.api.pushItems = async () => {
      throw new Error('Failed to fetch')
    }
    const s = new ProgressStore('u1', r.api, memStorage())
    s.answer('u01-02', 'good')
    await s.sync()
    expect(s.syncState).toBe('error')
    expect(s.dirtyItems.has('u01-02')).toBe(true)
  })
})

describe('dates', () => {
  it('streak counts consecutive days, allowing today to be empty', () => {
    const t = '2027-03-10'
    expect(streak({ '2027-03-10': { xp: 5 }, '2027-03-09': { xp: 5 }, '2027-03-07': { xp: 5 } }, t)).toBe(2)
    expect(streak({ '2027-03-09': { xp: 5 }, '2027-03-08': { xp: 5 } }, t)).toBe(2)
    expect(streak({ '2027-03-08': { xp: 5 } }, t)).toBe(0)
    expect(streak({}, t)).toBe(0)
  })
  it('week starts on Monday and addDays crosses months', () => {
    expect(weekStart('2027-03-20')).toBe('2027-03-15') // Saturday → Monday
    expect(weekStart('2027-03-15')).toBe('2027-03-15')
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
  })
})
