import type { Card } from './srs'
import { isLearned } from './srs'
import type { DialogueLine, Item, Unit } from './content'
import { syllables, wordTiles, type Tone } from './pinyin'

export type Exercise =
  | { kind: 'intro'; item: Item }
  | { kind: 'en2zh'; item: Item; options: Item[] }
  | { kind: 'listen'; item: Item; options: Item[] }
  | { kind: 'tone'; item: Item; options: Tone[][] }
  | { kind: 'tiles'; item: Item; tiles: { hanzi: string; pinyin: string }[]; shuffled: number[] }
  | { kind: 'speak'; item: Item }
  | { kind: 'sign'; item: Item; options: Item[] }
  | {
      kind: 'dialogue'
      dialogueTitle: string
      context: DialogueLine[]
      line: DialogueLine
      options: DialogueLine[]
    }

export interface LessonOptions {
  now: number
  newCount?: number
  reviewCount?: number
  speechSupported?: boolean
  rng?: () => number
  allItems: Item[]
  allUnits: Unit[]
}

export interface Lesson {
  unitId: string | null
  exercises: Exercise[]
  newItemIds: string[]
  reviewItemIds: string[]
}

export function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Small deterministic RNG for tests. */
export function seededRng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

/**
 * Near-synonyms that are both "right" in real life: never offer one as a
 * wrong option for another (e.g. 不客气 vs 没事 for "you're welcome").
 */
export const SYNONYM_GROUPS: string[][] = [
  ['谢谢', '谢谢你', '非常感谢', '谢谢你的帮助', '辛苦了'],
  ['不客气', '没事', '没关系', '没问题', '没关系，下次吧', '别担心'],
  ['对不起', '不好意思', '真对不起', '是我的错', '不好意思，我不是故意的'],
  ['你好', '您好', '大家好'],
  ['再见', '拜拜', '中国，再见！'],
  ['是', '对', '好', '好的', '可以', '要得'],
  ['不是', '不对'],
  ['太好了！', '太棒了', '好厉害！', '太酷了！', '巴适', '这次旅行太棒了', '太开心了！'],
  ['好吃！', '中国菜太好吃了！'],
  ['好看！', '拍得真好！', '太美了！', '风景真漂亮！'],
  ['买单', '结账'],
  ['厕所', '洗手间', '卫生间'],
  ['左转', '往左拐'],
  ['右转', '往右拐'],
  ['出租车', '滴滴'],
  ['在这里停', '请在这儿停车'],
  ['干杯！', '敬你一杯', '祝你健康！', '为我们的友谊干杯！'],
  ['我听不懂', '我不会说中文'],
  ['一路平安', '一路顺风'],
  ['索道', '缆车'],
  ['二', '两'],
  ['块', '元', '人民币'],
  ['多少钱？', '一共多少钱？', '门票多少钱？'],
  ['便宜一点吧', '能便宜点吗？', '最低多少？'],
  ['走路要多久？', '要多长时间？', '到山顶要多久？', '去机场要多长时间？'],
  ['小心', '小心台阶'],
  ['我不舒服', '我生病了'],
  ['救命！', '帮帮我', '你能帮我吗？'],
  ['叫救护车！', '打120'],
  ['照片', '拍照'],
  ['我扫你', '我扫你的微信'],
  ['付好了', '我来付', '我请客'],
  ['我想去……', '我要去……'],
  ['我要这个', '我买这个'],
  ['我不要', '我不买'],
  ['爬山', '上山'],
  ['我累了', '休息一下吧'],
  ['微信', '微信支付'],
  ['地铁', '地铁站'],
  ['火车', '高铁'],
  ['肉', '猪肉'],
  ['辣', '麻辣'],
  ['加油！', '祝你好运'],
  ['我喝多了', '随意'],
  ['再来一个', '再来一轮！'],
]
const GROUP_OF = new Map<string, number>()
SYNONYM_GROUPS.forEach((g, i) => g.forEach((h) => GROUP_OF.set(h, i)))

export function areSynonyms(a: Item, b: Item): boolean {
  const ga = GROUP_OF.get(a.hanzi)
  return ga !== undefined && ga === GROUP_OF.get(b.hanzi)
}

function pickDistractors(item: Item, pool: Item[], n: number, rng: () => number): Item[] {
  const seenEn = new Set([item.english.toLowerCase()])
  const seenHz = new Set([item.hanzi])
  const sameType = pool.filter((p) => p.type === item.type && p.unit === item.unit)
  const sameTypeOther = pool.filter((p) => p.type === item.type && p.unit !== item.unit)
  const rest = pool.filter((p) => p.type !== item.type)
  const out: Item[] = []
  for (const group of [shuffle(sameType, rng), shuffle(sameTypeOther, rng), shuffle(rest, rng)]) {
    for (const p of group) {
      if (out.length >= n) break
      const en = p.english.toLowerCase()
      if (p.id === item.id || seenEn.has(en) || seenHz.has(p.hanzi) || areSynonyms(item, p)) continue
      seenEn.add(en)
      seenHz.add(p.hanzi)
      out.push(p)
    }
  }
  return out
}

function toneOptions(item: Item, rng: () => number): Tone[][] | null {
  const t = syllables(item.numeric_pinyin).map((s) => s.tone)
  if (t.length < 1 || t.length > 2 || t.includes(5)) return null
  const key = (x: Tone[]) => x.join('')
  const opts = new Map<string, Tone[]>([[key(t), t]])
  const all: Tone[] = [1, 2, 3, 4]
  let guard = 0
  while (opts.size < 4 && guard++ < 100) {
    const cand: Tone[] = t.map((x) => (rng() < 0.6 ? all[Math.floor(rng() * 4)] : x)) as Tone[]
    // make the hardest contrast (2 vs 3) appear often
    if (rng() < 0.35) {
      const i = Math.floor(rng() * cand.length)
      if (cand[i] === 2) cand[i] = 3
      else if (cand[i] === 3) cand[i] = 2
    }
    opts.set(key(cand), cand)
  }
  return shuffle([...opts.values()], rng)
}

/** Pick the best exercise for testing an item, based on how well it is known. */
export function testExercise(
  item: Item,
  card: Card | undefined,
  opts: LessonOptions,
  rng: () => number,
  allow: { speak: boolean; tone: boolean; tiles: boolean },
): Exercise {
  const pool = opts.allItems
  if (item.type === 'sign') return { kind: 'sign', item, options: shuffle([item, ...pickDistractors(item, pool, 3, rng)], rng) }
  const reps = card?.reps ?? 0
  const candidates: Exercise['kind'][] = ['en2zh', 'listen']
  if (reps >= 1) {
    if (allow.tone && toneOptions(item, rng)) candidates.push('tone')
    const tiles = item.type === 'phrase' ? wordTiles(item.hanzi, item.pinyin, item.numeric_pinyin) : null
    if (allow.tiles && tiles && tiles.length >= 3 && tiles.length <= 8) candidates.push('tiles', 'tiles')
    if (allow.speak && opts.speechSupported && item.type === 'phrase') candidates.push('speak')
  } else {
    // first test right after the intro: recognition first
    if (allow.tone && toneOptions(item, rng) && rng() < 0.3) candidates.push('tone')
  }
  const kind = candidates[Math.floor(rng() * candidates.length)]
  switch (kind) {
    case 'tone':
      return { kind, item, options: toneOptions(item, rng)! }
    case 'tiles': {
      const tiles = wordTiles(item.hanzi, item.pinyin, item.numeric_pinyin)!
      let shuffled = shuffle(tiles.map((_, i) => i), rng)
      if (shuffled.every((v, i) => v === i)) shuffled = [...shuffled].reverse()
      return { kind, item, tiles, shuffled }
    }
    case 'speak':
      return { kind, item }
    case 'listen':
      return { kind, item, options: shuffle([item, ...pickDistractors(item, pool, 3, rng)], rng) }
    default:
      return { kind: 'en2zh', item, options: shuffle([item, ...pickDistractors(item, pool, 3, rng)], rng) }
  }
}

function dialogueExercise(unit: Unit, units: Unit[], rng: () => number): Exercise | null {
  if (!unit.dialogues.length) return null
  const d = unit.dialogues[Math.floor(rng() * unit.dialogues.length)]
  const youIdx = d.lines.map((l, i) => (l.speaker === 'you' && i > 0 ? i : -1)).filter((i) => i > 0)
  if (!youIdx.length) return null
  const idx = youIdx[Math.floor(rng() * youIdx.length)]
  const line = d.lines[idx]
  const others = shuffle(
    units.flatMap((u) => u.dialogues.flatMap((x) => x.lines)).filter((l) => l.speaker === 'you' && l.hanzi !== line.hanzi && !d.lines.includes(l)),
    rng,
  ).slice(0, 2)
  return {
    kind: 'dialogue',
    dialogueTitle: d.title,
    context: d.lines.slice(Math.max(0, idx - 2), idx),
    line,
    options: shuffle([line, ...others], rng),
  }
}

/**
 * Build a lesson: ~5 new items from the unit (intro + test), due reviews from
 * any unit, and a role-play line. Wrong answers are repeated at the end by the
 * lesson player, not here.
 */
export function buildLesson(unit: Unit | null, cards: Record<string, Card>, opts: LessonOptions): Lesson {
  const rng = opts.rng ?? Math.random
  const now = opts.now
  const newCount = opts.newCount ?? (unit?.items[0]?.type === 'sign' ? 6 : 5)
  const reviewTarget = opts.reviewCount ?? 4
  const byId = Object.fromEntries(opts.allItems.map((i) => [i.id, i]))

  const newItems = unit ? unit.items.filter((i) => !isLearned(cards[i.id])).slice(0, newCount) : []

  // due reviews: current unit first, then oldest due
  const due = Object.entries(cards)
    .filter(([id, c]) => c.due_at <= now && byId[id] && !newItems.some((n) => n.id === id))
    .sort(([a, ca], [b, cb]) => {
      const ua = unit && byId[a].unit === unit.id ? 0 : 1
      const ub = unit && byId[b].unit === unit.id ? 0 : 1
      return ua - ub || ca.due_at - cb.due_at
    })
    .map(([id]) => byId[id])
  let reviews = due.slice(0, newItems.length ? reviewTarget : reviewTarget + 6)

  // unit already finished and nothing due: practise the weakest items of the unit
  if (unit && !newItems.length && reviews.length < 6) {
    const weakest = [...unit.items]
      .filter((i) => !reviews.includes(i))
      .sort((a, b) => (cards[a.id]?.interval_days ?? 0) - (cards[b.id]?.interval_days ?? 0) || rng() - 0.5)
      .slice(0, 10 - reviews.length)
    reviews = [...reviews, ...weakest]
  }

  const exercises: Exercise[] = []
  const allow = { speak: true, tone: true, tiles: true }
  let speakUsed = false
  const testFor = (item: Item) => {
    const ex = testExercise(item, cards[item.id], opts, rng, { ...allow, speak: !speakUsed })
    if (ex.kind === 'speak') speakUsed = true
    return ex
  }

  // interleave: intro A, intro B, test A, review, intro C, test B, review ...
  const pendingTests: Item[] = []
  const reviewQueue = shuffle(reviews, rng)
  newItems.forEach((item, i) => {
    exercises.push({ kind: 'intro', item })
    if (i >= 1 && pendingTests.length) exercises.push(testFor(pendingTests.shift()!))
    pendingTests.push(item)
    if (reviewQueue.length && i % 2 === 1) exercises.push(testFor(reviewQueue.shift()!))
  })
  while (pendingTests.length || reviewQueue.length) {
    if (pendingTests.length) exercises.push(testFor(pendingTests.shift()!))
    if (reviewQueue.length) exercises.push(testFor(reviewQueue.shift()!))
  }
  if (unit) {
    const d = dialogueExercise(unit, opts.allUnits, rng)
    if (d) exercises.splice(Math.max(1, exercises.length - 1), 0, d)
  }

  return {
    unitId: unit?.id ?? null,
    exercises,
    newItemIds: newItems.map((i) => i.id),
    reviewItemIds: reviews.map((i) => i.id),
  }
}

/** Which unit should "Continue" open: first unit with unlearned items. */
export function nextUnit(units: Unit[], cards: Record<string, Card>): Unit {
  return units.find((u) => u.items.some((i) => !isLearned(cards[i.id]))) ?? units[units.length - 1]
}

export function unitProgress(unit: Unit, cards: Record<string, Card>): number {
  const learned = unit.items.filter((i) => isLearned(cards[i.id])).length
  return unit.items.length ? learned / unit.items.length : 0
}

export function exerciseItemId(ex: Exercise): string | null {
  return ex.kind === 'dialogue' ? null : ex.item.id
}
