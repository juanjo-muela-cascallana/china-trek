/** Local-day helpers (YYYY-MM-DD in the device time zone). */

export function dayKey(d: Date | number = new Date()): string {
  const x = typeof d === 'number' ? new Date(d) : d
  const m = String(x.getMonth() + 1).padStart(2, '0')
  const day = String(x.getDate()).padStart(2, '0')
  return `${x.getFullYear()}-${m}-${day}`
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number)
  return dayKey(new Date(y, m - 1, d + n))
}

/** Streak = consecutive days with xp > 0, ending today (or yesterday if today is still empty). */
export function streak(days: Record<string, { xp: number }>, today = dayKey()): number {
  let cur = days[today]?.xp > 0 ? today : addDays(today, -1)
  let n = 0
  while (days[cur]?.xp > 0) {
    n++
    cur = addDays(cur, -1)
  }
  return n
}

/** Monday-based start of the week of `key`. */
export function weekStart(key: string = dayKey()): string {
  const [y, m, d] = key.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  const diff = (dt.getDay() + 6) % 7
  return dayKey(new Date(y, m - 1, d - diff))
}

export function daysUntil(targetIso: string, now = Date.now()): number {
  return Math.max(0, Math.ceil((new Date(targetIso).getTime() - now) / (24 * 3600 * 1000)))
}
