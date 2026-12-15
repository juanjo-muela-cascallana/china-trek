/** Pinyin helpers: tones from numeric pinyin and tone-coloured segments. */

export type Tone = 1 | 2 | 3 | 4 | 5

const SYL_RE = /([a-zv]+?)([1-5])/g

/** "ni3 hao3" -> [{base:'ni',tone:3},{base:'hao',tone:3}] ; ASCII words without digits are skipped */
export function syllables(numeric: string): { base: string; tone: Tone }[] {
  const out: { base: string; tone: Tone }[] = []
  for (const word of numeric.toLowerCase().split(/\s+/)) {
    if (!/[1-5]/.test(word)) continue
    for (const m of word.matchAll(SYL_RE)) out.push({ base: m[1], tone: Number(m[2]) as Tone })
  }
  return out
}

export function tones(numeric: string): Tone[] {
  return syllables(numeric).map((s) => s.tone)
}

export interface Segment {
  text: string
  tone: Tone | null // null = punctuation / latin / spaces
}

/**
 * Split a tone-marked pinyin string into coloured segments, using the numeric
 * pinyin to know where each syllable starts and ends.
 */
export function toneSegments(marked: string, numeric: string): Segment[] {
  const words = numeric.split(/\s+/).filter(Boolean)
  const out: Segment[] = []
  const runRe = /[A-Za-zÀ-ɏ̀-ͯ]+/g // letters incl. tone-marked vowels
  let last = 0
  let wi = 0
  for (const m of marked.normalize('NFC').matchAll(runRe)) {
    const start = m.index ?? 0
    if (start > last) out.push({ text: marked.slice(last, start), tone: null })
    const run = m[0]
    const num = words[wi++] ?? ''
    if (!/[1-5]/.test(num)) {
      out.push({ text: run, tone: null })
    } else {
      let pos = 0
      const syls = [...num.matchAll(SYL_RE)]
      syls.forEach((s, idx) => {
        const len = idx === syls.length - 1 ? run.length - pos : s[1].length
        out.push({ text: run.slice(pos, pos + len), tone: Number(s[2]) as Tone })
        pos += len
      })
    }
    last = start + run.length
  }
  if (last < marked.length) out.push({ text: marked.slice(last), tone: null })
  return out
}

export const TONE_NAMES: Record<Tone, string> = {
  1: '1st · high flat ‾',
  2: '2nd · rising ˊ',
  3: '3rd · dip ˇ',
  4: '4th · falling ˋ',
  5: 'neutral · light',
}

export const TONE_ARROWS: Record<Tone, string> = { 1: '→', 2: '↗', 3: '↘↗', 4: '↘', 5: '•' }

/** Add tone mark to a toneless syllable, e.g. ('hao', 3) -> 'hǎo' */
export function markSyllable(base: string, tone: Tone): string {
  const s = base.replace(/v/g, 'ü')
  if (tone === 5) return s
  const marks: Record<string, string[]> = {
    a: ['ā', 'á', 'ǎ', 'à'],
    e: ['ē', 'é', 'ě', 'è'],
    i: ['ī', 'í', 'ǐ', 'ì'],
    o: ['ō', 'ó', 'ǒ', 'ò'],
    u: ['ū', 'ú', 'ǔ', 'ù'],
    ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
  }
  let idx = -1
  if (s.includes('a')) idx = s.indexOf('a')
  else if (s.includes('e')) idx = s.indexOf('e')
  else if (s.includes('ou')) idx = s.indexOf('o')
  else {
    for (let i = s.length - 1; i >= 0; i--) {
      if ('iouü'.includes(s[i])) {
        idx = i
        break
      }
    }
  }
  if (idx < 0) return s
  return s.slice(0, idx) + marks[s[idx]][tone - 1] + s.slice(idx + 1)
}

/** Count Chinese characters (for tile alignment). */
export function hanChars(s: string): string[] {
  return [...s].filter((c) => /[㐀-鿿]/.test(c))
}

/**
 * Split a phrase into word tiles: each pinyin word gets the matching run of
 * characters. Returns null when the phrase can't be aligned safely.
 */
export function wordTiles(hanzi: string, marked: string, numeric: string): { hanzi: string; pinyin: string }[] | null {
  if (/[A-Za-z0-9…]/.test(hanzi)) return null
  const chars = hanChars(hanzi)
  const numWords = numeric.split(/\s+/).filter(Boolean)
  const markedWords = marked
    .normalize('NFC')
    .replace(/[,.!?;:"“”…/()·、。,!?]/g, ' ')
    .replace(/'/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
  if (markedWords.length !== numWords.length) return null
  const tiles: { hanzi: string; pinyin: string }[] = []
  let ci = 0
  for (let i = 0; i < numWords.length; i++) {
    const syls = [...numWords[i].matchAll(SYL_RE)]
    let n = syls.length
    // erhua: "dianr3" is one syllable but two characters (点儿)
    const erhua = syls.filter((s) => s[1].endsWith('r') && s[1] !== 'er').length
    n += erhua
    if (n === 0) return null
    tiles.push({ hanzi: chars.slice(ci, ci + n).join(''), pinyin: markedWords[i] })
    ci += n
  }
  if (ci !== chars.length) return null
  return tiles
}
