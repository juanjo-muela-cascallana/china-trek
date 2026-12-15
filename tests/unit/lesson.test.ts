import { describe, expect, it } from 'vitest'
import { ALL_ITEMS, UNITS } from '../../src/lib/content'
import { buildLesson, nextUnit, seededRng, unitProgress } from '../../src/lib/lesson'
import { review, type Card } from '../../src/lib/srs'

const now = Date.UTC(2027, 0, 10)
const opts = (seed = 1) => ({ now, allItems: ALL_ITEMS, allUnits: UNITS, rng: seededRng(seed), speechSupported: true })

describe('lesson builder', () => {
  it('first lesson: 5 new items, each introduced before it is tested', () => {
    const l = buildLesson(UNITS[0], {}, opts())
    expect(l.newItemIds).toHaveLength(5)
    expect(l.newItemIds).toEqual(UNITS[0].items.slice(0, 5).map((i) => i.id))
    for (const id of l.newItemIds) {
      const intro = l.exercises.findIndex((e) => e.kind === 'intro' && e.item.id === id)
      const test = l.exercises.findIndex((e) => e.kind !== 'intro' && e.kind !== 'dialogue' && e.item.id === id)
      expect(intro).toBeGreaterThanOrEqual(0)
      expect(test).toBeGreaterThan(intro)
    }
    expect(l.exercises.length).toBeGreaterThanOrEqual(10)
    expect(l.exercises.length).toBeLessThanOrEqual(16)
  })
  it('no speaking or tiles for brand-new items', () => {
    for (let seed = 1; seed < 30; seed++) {
      const l = buildLesson(UNITS[2], {}, opts(seed))
      expect(l.exercises.some((e) => e.kind === 'speak' || e.kind === 'tiles')).toBe(false)
    }
  })
  it('multiple-choice options are unique and include the answer', () => {
    for (let seed = 1; seed < 50; seed++) {
      const u = UNITS[seed % UNITS.length]
      const l = buildLesson(u, {}, opts(seed))
      for (const e of l.exercises) {
        if (e.kind === 'en2zh' || e.kind === 'listen' || e.kind === 'sign') {
          expect(e.options).toHaveLength(4)
          expect(e.options.map((o) => o.id)).toContain(e.item.id)
          expect(new Set(e.options.map((o) => o.english.toLowerCase())).size).toBe(4)
          expect(new Set(e.options.map((o) => o.hanzi)).size).toBe(4)
        }
        if (e.kind === 'tone') {
          expect(e.options.map((o) => o.join(''))).toContain(e.item.numeric_pinyin.replace(/[^1-5]/g, ''))
          expect(new Set(e.options.map((o) => o.join(''))).size).toBe(e.options.length)
        }
        if (e.kind === 'dialogue') {
          expect(e.options).toContain(e.line)
          expect(e.line.speaker).toBe('you')
        }
      }
    }
  })
  it('includes due reviews from earlier units, skips not-due ones', () => {
    const cards: Record<string, Card> = {}
    UNITS[0].items.slice(0, 8).forEach((i, k) => {
      cards[i.id] = review(undefined, 'good', now - 2 * 86400000) // due yesterday
      if (k >= 6) cards[i.id] = review(cards[i.id], 'good', now) // not due
    })
    const l = buildLesson(UNITS[1], cards, opts())
    expect(l.reviewItemIds.length).toBeGreaterThan(0)
    for (const id of l.reviewItemIds) expect(cards[id].due_at).toBeLessThanOrEqual(now)
  })
  it('review-only lesson (no unit) uses due cards only', () => {
    const cards: Record<string, Card> = {}
    UNITS[3].items.slice(0, 3).forEach((i) => (cards[i.id] = review(undefined, 'again', now - 3600000)))
    const l = buildLesson(null, cards, opts())
    expect(l.newItemIds).toEqual([])
    expect(l.reviewItemIds.sort()).toEqual(UNITS[3].items.slice(0, 3).map((i) => i.id).sort())
    expect(buildLesson(null, {}, opts()).exercises).toEqual([])
  })
  it('finished unit gives a practice lesson of its weakest items', () => {
    const cards: Record<string, Card> = {}
    for (const i of UNITS[0].items) cards[i.id] = review(review(undefined, 'good', now), 'good', now)
    const l = buildLesson(UNITS[0], cards, opts())
    expect(l.newItemIds).toEqual([])
    expect(l.exercises.length).toBeGreaterThan(5)
    expect(unitProgress(UNITS[0], cards)).toBe(1)
    expect(nextUnit(UNITS, cards).id).toBe('u02')
  })
})

describe('synonym groups', () => {
  it('every hanzi in SYNONYM_GROUPS exists in the course', async () => {
    const { SYNONYM_GROUPS } = await import('../../src/lib/lesson')
    const hz = new Set(ALL_ITEMS.map((i) => i.hanzi))
    for (const g of SYNONYM_GROUPS) for (const h of g) expect(hz.has(h), h).toBe(true)
  })
  it('never offers a synonym as a wrong option', async () => {
    const { areSynonyms } = await import('../../src/lib/lesson')
    for (let seed = 1; seed < 200; seed++) {
      const l = buildLesson(UNITS[seed % UNITS.length], {}, opts(seed))
      for (const e of l.exercises)
        if (e.kind === 'en2zh' || e.kind === 'listen') for (const o of e.options) if (o.id !== e.item.id) expect(areSynonyms(e.item, o), `${e.item.hanzi} vs ${o.hanzi}`).toBe(false)
    }
  })
})
