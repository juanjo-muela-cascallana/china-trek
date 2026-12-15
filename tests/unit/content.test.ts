import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import survival from '../../src/content/survival.json'
import { ALL_ITEMS, CITIES, UNITS } from '../../src/lib/content'

const pub = (p: string) => resolve(process.cwd(), 'public', p)

describe('content', () => {
  it('has 22 units and ~700 items with unique ids', () => {
    expect(UNITS).toHaveLength(22)
    expect(ALL_ITEMS.length).toBeGreaterThan(600)
    expect(new Set(ALL_ITEMS.map((i) => i.id)).size).toBe(ALL_ITEMS.length)
  })
  it('every unit belongs to a route city and has a dialogue', () => {
    for (const u of UNITS) {
      expect(CITIES).toContain(u.city)
      expect(u.dialogues.length).toBeGreaterThan(0)
      expect(u.dialogues.every((d) => d.lines.some((l) => l.speaker === 'you'))).toBe(true)
    }
  })
  it('has ~40+ sign characters to recognise', () => {
    expect(ALL_ITEMS.filter((i) => i.type === 'sign').length).toBeGreaterThanOrEqual(40)
  })
  it('every item and dialogue line has an audio file', () => {
    for (const i of ALL_ITEMS) {
      expect(existsSync(pub(i.audio)), i.audio).toBe(true)
      if (i.audio_slow) expect(existsSync(pub(i.audio_slow)), i.audio_slow).toBe(true)
    }
    for (const l of UNITS.flatMap((u) => u.dialogues.flatMap((d) => d.lines))) expect(existsSync(pub(l.audio)), l.audio).toBe(true)
    for (const c of survival.cards) expect(existsSync(pub(`audio/${c.id}.mp3`)), c.id).toBe(true)
  })
  it('survival kit phrases all exist in the course', () => {
    const hz = new Set(ALL_ITEMS.map((i) => i.hanzi))
    for (const s of survival.sections) for (const h of s.hanzi) expect(hz.has(h), h).toBe(true)
  })
})
