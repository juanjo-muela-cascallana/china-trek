/**
 * Offline-first progress store.
 * Every change is written to IndexedDB at once, marked dirty, and pushed to
 * Supabase when online. On start (and on reconnect) the store pulls remote
 * rows and merges them: per item the newest `last_seen` wins; per day the
 * larger value of each counter wins.
 */
import { get, set, del } from 'idb-keyval'
import type { Card, Grade } from './srs'
import { review } from './srs'
import { dayKey } from './dates'

export interface DayStat {
  xp: number
  minutes: number
  items_learned: number
}

interface Snapshot {
  cards: Record<string, Card>
  days: Record<string, DayStat>
  dirtyItems: string[]
  dirtyDays: string[]
  lastSync: number
}

/** Minimal surface of the Supabase client used here (makes testing easy). */
export interface RemoteApi {
  pullItems(userId: string): Promise<{ item_id: string; ease: number; interval_days: number; due_at: string; reps: number; lapses: number; last_seen: string }[]>
  pullDays(userId: string): Promise<{ day: string; xp: number; minutes: number; items_learned: number }[]>
  pushItems(rows: Record<string, unknown>[]): Promise<void>
  pushDays(rows: Record<string, unknown>[]): Promise<void>
  deleteItems(userId: string): Promise<void>
}

export type SyncState = 'idle' | 'syncing' | 'offline' | 'error'

export class ProgressStore {
  cards: Record<string, Card> = {}
  days: Record<string, DayStat> = {}
  dirtyItems = new Set<string>()
  dirtyDays = new Set<string>()
  lastSync = 0
  syncState: SyncState = 'idle'
  syncError = ''
  version = 0
  private listeners = new Set<() => void>()
  private syncing: Promise<void> | null = null
  private pushTimer: ReturnType<typeof setTimeout> | null = null
  readonly userId: string
  private remote: RemoteApi | null
  private storage: { get: typeof get; set: typeof set; del: typeof del }

  constructor(userId: string, remote: RemoteApi | null, storage = { get, set, del }) {
    this.userId = userId
    this.remote = remote
    this.storage = storage
  }

  private get key() {
    return `ct:progress:${this.userId}`
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  getVersion = () => this.version

  private emit() {
    this.version++
    this.listeners.forEach((l) => l())
  }

  async load() {
    try {
      const snap = (await this.storage.get(this.key)) as Snapshot | undefined
      if (snap) {
        this.cards = snap.cards ?? {}
        this.days = snap.days ?? {}
        this.dirtyItems = new Set(snap.dirtyItems ?? [])
        this.dirtyDays = new Set(snap.dirtyDays ?? [])
        this.lastSync = snap.lastSync ?? 0
      }
    } catch {
      // IndexedDB unavailable (private mode): fall back to localStorage
      try {
        const raw = localStorage.getItem(this.key)
        if (raw) Object.assign(this, JSON.parse(raw))
      } catch {
        /* ignore */
      }
    }
    this.emit()
  }

  private async persist() {
    const snap: Snapshot = {
      cards: this.cards,
      days: this.days,
      dirtyItems: [...this.dirtyItems],
      dirtyDays: [...this.dirtyDays],
      lastSync: this.lastSync,
    }
    try {
      await this.storage.set(this.key, snap)
    } catch {
      try {
        localStorage.setItem(this.key, JSON.stringify(snap))
      } catch {
        /* ignore */
      }
    }
  }

  answer(itemId: string, grade: Grade, now = Date.now()) {
    this.cards = { ...this.cards, [itemId]: review(this.cards[itemId], grade, now) }
    this.dirtyItems.add(itemId)
    void this.persist()
    this.emit()
    this.schedulePush()
  }

  addActivity(delta: Partial<DayStat>, day = dayKey()) {
    const d = this.days[day] ?? { xp: 0, minutes: 0, items_learned: 0 }
    this.days = {
      ...this.days,
      [day]: {
        xp: d.xp + (delta.xp ?? 0),
        minutes: d.minutes + (delta.minutes ?? 0),
        items_learned: d.items_learned + (delta.items_learned ?? 0),
      },
    }
    this.dirtyDays.add(day)
    void this.persist()
    this.emit()
    this.schedulePush()
  }

  async resetItems() {
    this.cards = {}
    this.dirtyItems.clear()
    await this.persist()
    this.emit()
    if (this.remote) await this.remote.deleteItems(this.userId)
  }

  private schedulePush() {
    if (this.pushTimer) clearTimeout(this.pushTimer)
    this.pushTimer = setTimeout(() => void this.sync(), 1500)
  }

  /** Merge remote rows into local state. */
  mergeRemote(
    items: Awaited<ReturnType<RemoteApi['pullItems']>>,
    days: Awaited<ReturnType<RemoteApi['pullDays']>>,
  ) {
    const cards = { ...this.cards }
    for (const r of items) {
      const remote: Card = {
        ease: Number(r.ease),
        interval_days: Number(r.interval_days),
        due_at: new Date(r.due_at).getTime(),
        reps: r.reps,
        lapses: r.lapses,
        last_seen: new Date(r.last_seen).getTime(),
      }
      const local = cards[r.item_id]
      if (!local || remote.last_seen > local.last_seen) {
        cards[r.item_id] = remote
        this.dirtyItems.delete(r.item_id)
      } else if (local.last_seen > remote.last_seen) {
        this.dirtyItems.add(r.item_id)
      }
    }
    const dayMap = { ...this.days }
    for (const r of days) {
      const local = dayMap[r.day]
      if (!local) {
        dayMap[r.day] = { xp: r.xp, minutes: r.minutes, items_learned: r.items_learned }
        continue
      }
      const merged = {
        xp: Math.max(local.xp, r.xp),
        minutes: Math.max(local.minutes, r.minutes),
        items_learned: Math.max(local.items_learned, r.items_learned),
      }
      if (merged.xp !== r.xp || merged.minutes !== r.minutes || merged.items_learned !== r.items_learned) this.dirtyDays.add(r.day)
      dayMap[r.day] = merged
    }
    this.cards = cards
    this.days = dayMap
  }

  sync(): Promise<void> {
    if (!this.remote) return Promise.resolve()
    if (this.syncing) return this.syncing
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.syncState = 'offline'
      this.emit()
      return Promise.resolve()
    }
    const remote = this.remote
    this.syncState = 'syncing'
    this.emit()
    this.syncing = (async () => {
      try {
        const [items, days] = await Promise.all([remote.pullItems(this.userId), remote.pullDays(this.userId)])
        this.mergeRemote(items, days)
        const itemIds = [...this.dirtyItems]
        if (itemIds.length) {
          const rows = itemIds
            .filter((id) => this.cards[id])
            .map((id) => {
              const c = this.cards[id]
              return {
                user_id: this.userId,
                item_id: id,
                ease: c.ease,
                interval_days: c.interval_days,
                due_at: new Date(c.due_at).toISOString(),
                reps: c.reps,
                lapses: c.lapses,
                last_seen: new Date(c.last_seen).toISOString(),
              }
            })
          for (let i = 0; i < rows.length; i += 500) await remote.pushItems(rows.slice(i, i + 500))
          itemIds.forEach((id) => this.dirtyItems.delete(id))
        }
        const dayKeys = [...this.dirtyDays]
        if (dayKeys.length) {
          await remote.pushDays(
            dayKeys.filter((d) => this.days[d]).map((d) => ({ user_id: this.userId, day: d, ...this.days[d] })),
          )
          dayKeys.forEach((d) => this.dirtyDays.delete(d))
        }
        this.lastSync = Date.now()
        this.syncState = 'idle'
        this.syncError = ''
      } catch (e) {
        this.syncState = typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error'
        this.syncError = (e as Error).message
      } finally {
        await this.persist()
        this.syncing = null
        this.emit()
      }
    })()
    return this.syncing
  }

  pendingCount() {
    return this.dirtyItems.size + this.dirtyDays.size
  }
}

export function supabaseRemote(client: import('@supabase/supabase-js').SupabaseClient): RemoteApi {
  const check = <T,>(r: { data: T | null; error: { message: string } | null }): T => {
    if (r.error) throw new Error(r.error.message)
    return r.data as T
  }
  return {
    async pullItems(userId) {
      return check(
        await client
          .from('item_progress')
          .select('item_id,ease,interval_days,due_at,reps,lapses,last_seen')
          .eq('user_id', userId)
          .limit(5000),
      )
    },
    async pullDays(userId) {
      return check(await client.from('daily_activity').select('day,xp,minutes,items_learned').eq('user_id', userId).limit(1000))
    },
    async pushItems(rows) {
      check(await client.from('item_progress').upsert(rows, { onConflict: 'user_id,item_id' }))
    },
    async pushDays(rows) {
      check(await client.from('daily_activity').upsert(rows, { onConflict: 'user_id,day' }))
    },
    async deleteItems(userId) {
      check(await client.from('item_progress').delete().eq('user_id', userId))
    },
  }
}
