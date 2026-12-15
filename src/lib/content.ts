export type ItemType = 'word' | 'phrase' | 'sign'

export interface Item {
  id: string
  hanzi: string
  pinyin: string
  numeric_pinyin: string
  english: string
  literal?: string
  tip?: string
  unit: string
  type: ItemType
  tts: string
  audio: string
  audio_slow?: string
}

export interface DialogueLine {
  id: string
  speaker: 'you' | 'them'
  hanzi: string
  pinyin: string
  numeric_pinyin: string
  english: string
  tts: string
  audio: string
  audio_slow?: string
}

export interface Dialogue {
  id: string
  title: string
  lines: DialogueLine[]
}

export interface Unit {
  id: string
  number: number
  title: string
  emoji: string
  city: string
  goal: string
  items: Item[]
  dialogues: Dialogue[]
}

const modules = import.meta.glob('../content/unit-*.json', { eager: true, import: 'default' })

export const UNITS: Unit[] = Object.keys(modules)
  .sort()
  .map((k) => modules[k] as Unit)

export const ALL_ITEMS: Item[] = UNITS.flatMap((u) => u.items)

export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ALL_ITEMS.map((i) => [i.id, i]))

export const UNIT_BY_ID: Record<string, Unit> = Object.fromEntries(UNITS.map((u) => [u.id, u]))

export const CITIES = ['Beijing', 'Shanghai', 'Chongqing', 'Chengdu', 'Zhangjiajie'] as const
export type City = (typeof CITIES)[number]

export const CITY_INFO: Record<City, { hanzi: string; pinyin: string; blurb: string }> = {
  Beijing: { hanzi: '北京', pinyin: 'Běijīng', blurb: 'Basics, numbers, taxis & trains' },
  Shanghai: { hanzi: '上海', pinyin: 'Shànghǎi', blurb: 'Hotels, food & paying' },
  Chongqing: { hanzi: '重庆', pinyin: 'Chóngqìng', blurb: 'Shopping, time & directions' },
  Chengdu: { hanzi: '成都', pinyin: 'Chéngdū', blurb: 'Sights, nature, friends & nightlife' },
  Zhangjiajie: { hanzi: '张家界', pinyin: 'Zhāngjiājiè', blurb: 'Photos, problems, signs & the finale' },
}
