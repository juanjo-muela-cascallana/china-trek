import { describe, expect, it } from 'vitest'
import { lcs, normalizeHanzi, similarity, speechMatches, tilesCorrect } from '../../src/lib/match'

describe('answer matching', () => {
  it('normalises punctuation and spaces', () => {
    expect(normalizeHanzi('你好, 我 叫!')).toBe('你好我叫')
  })
  it('lcs', () => {
    expect(lcs('我要这个', '我要那个')).toBe(3)
  })
  it('exact and contained matches score 1', () => {
    expect(similarity('你好', '你好!')).toBe(1)
    expect(similarity('嗯你好呀', '你好')).toBe(1)
  })
  it('lenient: one wrong character still passes for long phrases', () => {
    expect(speechMatches(['我对花声过敏'], '我对花生过敏').ok).toBe(true)
  })
  it('wrong phrase fails', () => {
    expect(speechMatches(['谢谢'], '多少钱?').ok).toBe(false)
  })
  it('uses the best of several alternatives', () => {
    const r = speechMatches(['下下', '谢谢'], '谢谢')
    expect(r.ok).toBe(true)
    expect(r.best).toBe('谢谢')
  })
  it('empty transcript fails', () => {
    expect(speechMatches([], '你好').ok).toBe(false)
  })
  it('tiles order', () => {
    expect(tilesCorrect([0, 1, 2], 3)).toBe(true)
    expect(tilesCorrect([1, 0, 2], 3)).toBe(false)
    expect(tilesCorrect([0, 1], 3)).toBe(false)
  })
})
