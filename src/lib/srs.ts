/**
 * SM-2 style spaced repetition (simplified for a 3-month horizon).
 * - correct answers grow the interval: 1 day, 3 days, then interval × ease
 * - wrong answers reset reps, drop ease by 0.2, and make the card due in 10 min
 * - interval is capped at MAX_INTERVAL so everything stays fresh for the trip
 */

export interface Card {
  ease: number
  interval_days: number
  due_at: number // epoch ms
  reps: number
  lapses: number
  last_seen: number // epoch ms
}

export const DAY = 24 * 60 * 60 * 1000
export const MIN_EASE = 1.3
export const MAX_EASE = 3.0
export const START_EASE = 2.5
export const MAX_INTERVAL = 30
export const RELEARN_MS = 10 * 60 * 1000

export type Grade = 'again' | 'good' | 'easy'

export function newCard(now: number): Card {
  return { ease: START_EASE, interval_days: 0, due_at: now, reps: 0, lapses: 0, last_seen: now }
}

export function review(card: Card | undefined, grade: Grade, now: number): Card {
  const c = card ? { ...card } : newCard(now)
  c.last_seen = now
  if (grade === 'again') {
    c.lapses += card ? 1 : 0
    c.reps = 0
    c.interval_days = 0
    c.ease = Math.max(MIN_EASE, c.ease - 0.2)
    c.due_at = now + RELEARN_MS
    return c
  }
  c.reps += 1
  if (c.reps === 1) c.interval_days = 1
  else if (c.reps === 2) c.interval_days = grade === 'easy' ? 4 : 3
  else c.interval_days = Math.round(c.interval_days * c.ease * (grade === 'easy' ? 1.3 : 1))
  if (grade === 'easy') c.ease = Math.min(MAX_EASE, c.ease + 0.15)
  c.interval_days = Math.min(MAX_INTERVAL, Math.max(1, c.interval_days))
  c.due_at = now + c.interval_days * DAY
  return c
}

export function isDue(card: Card | undefined, now: number): boolean {
  return !!card && card.due_at <= now
}

/** An item counts as "learned" once it has been introduced and answered correctly. */
export function isLearned(card: Card | undefined): boolean {
  return !!card && (card.reps > 0 || card.interval_days > 0 || card.lapses > 0)
}

/** "Mastered" = survived to an interval of 3 weeks or more. */
export function isMastered(card: Card | undefined): boolean {
  return !!card && card.interval_days >= 21
}

export function dueCount(cards: Record<string, Card>, now: number): number {
  let n = 0
  for (const id in cards) if (cards[id].due_at <= now) n++
  return n
}
