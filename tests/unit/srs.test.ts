import { describe, expect, it } from 'vitest'
import { DAY, MAX_INTERVAL, MIN_EASE, RELEARN_MS, dueCount, isLearned, isMastered, review } from '../../src/lib/srs'

const now = Date.UTC(2027, 0, 1)

describe('SM-2 scheduling', () => {
  it('first correct answer schedules 1 day', () => {
    const c = review(undefined, 'good', now)
    expect(c.reps).toBe(1)
    expect(c.interval_days).toBe(1)
    expect(c.due_at).toBe(now + DAY)
    expect(isLearned(c)).toBe(true)
  })
  it('grows 1 → 3 → ×ease', () => {
    let c = review(undefined, 'good', now)
    c = review(c, 'good', now + DAY)
    expect(c.interval_days).toBe(3)
    c = review(c, 'good', now + 4 * DAY)
    expect(c.interval_days).toBe(Math.round(3 * 2.5))
  })
  it('wrong answer resets and is due in 10 minutes', () => {
    let c = review(undefined, 'good', now)
    c = review(c, 'good', now)
    c = review(c, 'again', now)
    expect(c.reps).toBe(0)
    expect(c.lapses).toBe(1)
    expect(c.interval_days).toBe(0)
    expect(c.due_at).toBe(now + RELEARN_MS)
    expect(c.ease).toBeCloseTo(2.3)
  })
  it('ease never falls below the minimum', () => {
    let c = review(undefined, 'good', now)
    for (let i = 0; i < 20; i++) c = review(c, 'again', now)
    expect(c.ease).toBe(MIN_EASE)
  })
  it('interval is capped for the trip horizon', () => {
    let c = review(undefined, 'easy', now)
    for (let i = 0; i < 12; i++) c = review(c, 'easy', now)
    expect(c.interval_days).toBe(MAX_INTERVAL)
    expect(isMastered(c)).toBe(true)
  })
  it('counts due cards', () => {
    const a = review(undefined, 'good', now)
    const b = review(undefined, 'again', now)
    expect(dueCount({ a, b }, now + RELEARN_MS)).toBe(1)
    expect(dueCount({ a, b }, now + DAY)).toBe(2)
  })
  it('does not mutate the input card', () => {
    const a = review(undefined, 'good', now)
    const copy = { ...a }
    review(a, 'again', now)
    expect(a).toEqual(copy)
  })
})
