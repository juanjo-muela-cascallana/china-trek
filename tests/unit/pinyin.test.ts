import { describe, expect, it } from 'vitest'
import { markSyllable, syllables, toneSegments, tones, wordTiles } from '../../src/lib/pinyin'
import { ALL_ITEMS, UNITS } from '../../src/lib/content'

describe('pinyin helpers', () => {
  it('reads tones from numeric pinyin', () => {
    expect(tones('ni3 hao3')).toEqual([3, 3])
    expect(tones('xie4xie5')).toEqual([4, 5])
    expect(tones('WiFi mi4ma3')).toEqual([4, 3])
    expect(syllables('yi4dianr3')).toEqual([
      { base: 'yi', tone: 4 },
      { base: 'dianr', tone: 3 },
    ])
  })
  it('marks syllables correctly', () => {
    expect(markSyllable('hao', 3)).toBe('hǎo')
    expect(markSyllable('lv', 4)).toBe('lǜ')
    expect(markSyllable('gui', 4)).toBe('guì')
    expect(markSyllable('liu', 2)).toBe('liú')
    expect(markSyllable('dou', 1)).toBe('dōu')
    expect(markSyllable('ma', 5)).toBe('ma')
  })
  it('colours each syllable', () => {
    const s = toneSegments('xièxie nǐ!', 'xie4xie5 ni3')
    expect(s.filter((x) => x.tone).map((x) => [x.text, x.tone])).toEqual([
      ['xiè', 4],
      ['xie', 5],
      ['nǐ', 3],
    ])
    expect(s.map((x) => x.text).join('')).toBe('xièxie nǐ!')
  })
  it('tone segments rebuild every item and dialogue line exactly', () => {
    const lines = UNITS.flatMap((u) => u.dialogues.flatMap((d) => d.lines))
    for (const o of [...ALL_ITEMS, ...lines]) {
      const segs = toneSegments(o.pinyin, o.numeric_pinyin)
      expect(segs.map((s) => s.text).join(''), o.id).toBe(o.pinyin.normalize('NFC'))
      expect(segs.filter((s) => s.tone).length, o.id).toBe(syllables(o.numeric_pinyin).length)
    }
  })
  it('splits phrases into word tiles', () => {
    expect(wordTiles('我要这个', 'wǒ yào zhège', 'wo3 yao4 zhe4ge4')).toEqual([
      { hanzi: '我', pinyin: 'wǒ' },
      { hanzi: '要', pinyin: 'yào' },
      { hanzi: '这个', pinyin: 'zhège' },
    ])
    expect(wordTiles('我会说一点儿中文', 'wǒ huì shuō yìdiǎnr Zhōngwén', 'wo3 hui4 shuo1 yi4dianr3 zhong1wen2')?.[3]).toEqual({ hanzi: '一点儿', pinyin: 'yìdiǎnr' })
    expect(wordTiles('WiFi密码是多少?', 'WiFi mìmǎ shì duōshao?', 'WiFi mi4ma3 shi4 duo1shao5')).toBeNull()
  })
  it('every phrase tile split rebuilds the hanzi', () => {
    for (const i of ALL_ITEMS.filter((x) => x.type === 'phrase')) {
      const t = wordTiles(i.hanzi, i.pinyin, i.numeric_pinyin)
      if (t) expect(t.map((x) => x.hanzi).join(''), i.id).toBe([...i.hanzi].filter((c) => /[㐀-鿿]/.test(c)).join(''))
    }
  })
})
