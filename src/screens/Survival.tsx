import { useEffect, useMemo, useState } from 'react'
import survival from '../content/survival.json'
import { ALL_ITEMS, type Item } from '../lib/content'
import { playAudio, prefetchAudio } from '../lib/audio'
import { Pinyin } from '../components/Pinyin'
import { Button, SpeakerButton } from '../components/ui'
import { Panda } from '../components/Art'

const BY_HANZI: Record<string, Item> = {}
for (const i of ALL_ITEMS) if (!BY_HANZI[i.hanzi]) BY_HANZI[i.hanzi] = i

export const SECTIONS = survival.sections.map((s) => ({ ...s, items: s.hanzi.map((h) => BY_HANZI[h]).filter(Boolean) }))
interface ShowCard {
  id: string
  hanzi: string
  english: string
  custom?: string
}
const CARDS: ShowCard[] = survival.cards

const FOOD_UNITS = new Set(['u07', 'u08', 'u09'])
const FOOD_SIGNS = new Set(['饭', '面', '鸡', '牛', '猪', '鱼', '羊', '肉', '菜', '辣', '酒', '茶'])
const MENU = ALL_ITEMS.filter((i) => (FOOD_UNITS.has(i.unit) && i.type === 'word') || (i.type === 'sign' && FOOD_SIGNS.has(i.hanzi)) || ['啤酒', '白酒', '烧烤', '鸡尾酒', '红酒'].includes(i.hanzi))

const TIPS: { title: string; body: string }[] = [
  { title: 'Alipay 支付宝', body: 'Install before you fly. Add your Visa/Mastercard under "Bank cards" and verify your passport. SMS codes can fail on roaming, so set it up at home. Most shops: you scan their QR code ("我扫你") and type the amount.' },
  { title: 'WeChat 微信 + WeChat Pay', body: 'Needed to add new friends and for many mini-programs (museum bookings, restaurant ordering). Link a card under Me → Services → Wallet. Ask a friend who already uses WeChat to help verify a new account.' },
  { title: 'DiDi 滴滴', body: 'Use the DiDi app (English UI) or the DiDi mini-program inside Alipay. Check the plate number before you get in. Drivers often ask for the last 4 digits of your phone (尾号).' },
  { title: 'Trains: 12306 & Trip.com', body: 'Book high-speed trains in the official 12306 app (English) or Trip.com. Your passport is the ticket: scan it at the gates. Arrive 45 minutes early for security and the right station (东/南/西/北).' },
  { title: 'Maps', body: 'Google Maps is not reliable in China. Use Apple Maps or Amap (高德地图 Gāodé). Search addresses in Chinese characters when you can.' },
  { title: 'Internet & apps', body: 'Google, WhatsApp, Instagram and Gmail are blocked on Chinese networks. Data roaming or a travel eSIM from a non-Chinese provider usually still reaches them. Download offline Chinese in Google Translate or Apple Translate before you go.' },
  { title: 'Power', body: 'Rent shared power banks (充电宝) in any restaurant or mall with Alipay or WeChat, return anywhere. US two-flat-pin plugs fit most Chinese sockets.' },
  { title: 'Emergency numbers', body: '110 police · 120 ambulance · 119 fire. Keep a photo of your passport and visa page. US citizens: the embassy is in Beijing; consulates in Shanghai and Chengdu.' },
]

function Phrase({ item }: { item: Item }) {
  return (
    <button onClick={() => void playAudio(item.audio, item.tts)} className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left ring-1 ring-black/5 active:bg-gold-100">
      <span className="text-xl" aria-hidden="true">🔊</span>
      <span className="min-w-0 flex-1">
        <span className="han block text-xl font-bold text-berkeley">{item.hanzi}</span>
        <Pinyin pinyin={item.pinyin} numeric={item.numeric_pinyin} className="block text-sm" />
        <span className="block text-sm text-berkeley-500">{item.english}</span>
      </span>
    </button>
  )
}

function FullCard({ card, onClose }: { card: ShowCard; onClose: () => void }) {
  const [addr, setAddr] = useState(() => localStorage.getItem('ct-hotel-address') ?? '')
  const [name, setName] = useState(() => localStorage.getItem('ct-hotel-name') ?? '')
  const [editing, setEditing] = useState(card.custom === 'address' && !addr)
  const save = () => {
    localStorage.setItem('ct-hotel-address', addr)
    localStorage.setItem('ct-hotel-name', name)
    setEditing(false)
  }
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white safe-top safe-bottom" role="dialog" aria-modal="true" aria-label={card.english}>
      <div className="flex items-center justify-between px-4 py-2">
        <SpeakerButton onClick={() => void playAudio(`audio/${card.id}.mp3`, card.hanzi)} />
        <button onClick={onClose} className="rounded-full bg-berkeley-100 px-4 py-2 font-bold text-berkeley">
          Close ✕
        </button>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="han text-4xl font-bold leading-snug text-ink sm:text-5xl">{card.hanzi}</p>
        {card.custom === 'address' && !editing && (
          <>
            {name && <p className="han mt-6 text-3xl font-bold text-cnred">{name}</p>}
            <p className="han mt-3 text-3xl font-bold leading-snug text-berkeley">{addr || '(no address yet)'}</p>
            <button onClick={() => setEditing(true)} className="mt-6 text-sm text-berkeley-500 underline">
              Edit address
            </button>
          </>
        )}
        {editing && (
          <div className="mt-6 w-full max-w-md space-y-3 text-left">
            <p className="text-sm text-berkeley-500">Paste your hotel's name and address in Chinese (from the booking email, Trip.com or Amap).</p>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="酒店名字 Hotel name" className="w-full rounded-xl border-2 border-berkeley-100 px-4 py-3" aria-label="Hotel name" />
            <textarea value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="地址 Address in Chinese" rows={3} className="w-full rounded-xl border-2 border-berkeley-100 px-4 py-3" aria-label="Hotel address" />
            <Button onClick={save} className="w-full">
              Save
            </Button>
          </div>
        )}
        <p className="mt-8 text-base text-berkeley-500">{card.english}</p>
      </div>
    </div>
  )
}

export function SurvivalScreen({ loggedIn, onBack }: { loggedIn: boolean; onBack: () => void }) {
  const [tab, setTab] = useState<'phrases' | 'cards' | 'menu' | 'tips'>('phrases')
  const [open, setOpen] = useState<string>('essentials')
  const [card, setCard] = useState<ShowCard | null>(null)
  const [q, setQ] = useState('')

  // cache the kit's audio for offline use
  useEffect(() => {
    const paths = SECTIONS.flatMap((s) => s.items.map((i) => i.audio)).concat(CARDS.map((c) => `audio/${c.id}.mp3`)).concat(MENU.map((m) => m.audio))
    const t = setTimeout(() => void prefetchAudio(paths), 1500)
    return () => clearTimeout(t)
  }, [])

  const menu = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return MENU
    return MENU.filter((m) => m.hanzi.includes(s) || m.english.toLowerCase().includes(s) || m.numeric_pinyin.replace(/[0-9 ]/g, '').includes(s.replace(/\s/g, '')))
  }, [q])

  return (
    <div className="ink-bg min-h-dvh pb-28">
      <header className="bg-berkeley px-4 pb-4 text-white safe-top">
        <div className="mx-auto flex max-w-md items-center gap-3 pt-2">
          {!loggedIn && (
            <button onClick={onBack} className="rounded-full bg-white/10 px-3 py-1 text-sm" aria-label="Back to login">
              ← Back
            </button>
          )}
          <Panda size={44} />
          <div>
            <h1 className="text-xl font-extrabold">Survival kit 🧳</h1>
            <p className="text-xs text-berkeley-100">Works offline · tap any phrase to hear it</p>
          </div>
        </div>
        <div className="mx-auto mt-3 grid max-w-md grid-cols-4 gap-1 rounded-2xl bg-white/10 p-1" role="tablist">
          {(
            [
              ['phrases', 'Phrases'],
              ['cards', 'Show'],
              ['menu', 'Menu'],
              ['tips', 'Apps'],
            ] as const
          ).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-xl py-2 text-sm font-bold ${tab === k ? 'bg-gold text-berkeley' : 'text-white'}`}>
              {l}
            </button>
          ))}
        </div>
      </header>

      <div className="mx-auto max-w-md px-4 pt-4">
        {tab === 'phrases' &&
          SECTIONS.map((s) => (
            <section key={s.id} className="mb-3">
              <button onClick={() => setOpen(open === s.id ? '' : s.id)} aria-expanded={open === s.id} className="flex w-full items-center justify-between rounded-2xl bg-berkeley-100/70 px-4 py-3 font-extrabold text-berkeley">
                <span>
                  {s.emoji} {s.title}
                </span>
                <span>{open === s.id ? '−' : '+'}</span>
              </button>
              {open === s.id && (
                <div className="mt-2 space-y-2">
                  {s.items.map((i) => (
                    <Phrase key={i.id} item={i} />
                  ))}
                </div>
              )}
            </section>
          ))}

        {tab === 'cards' && (
          <div className="space-y-3">
            <p className="text-sm text-berkeley-500">Tap a card to show it full-screen to a driver, waiter or pharmacist.</p>
            {CARDS.map((c) => (
              <button key={c.id} onClick={() => setCard(c)} className="w-full rounded-2xl bg-white p-4 text-left ring-1 ring-black/5 active:bg-gold-100">
                <p className="han text-lg font-bold text-berkeley">{c.hanzi}</p>
                <p className="text-sm text-berkeley-500">{c.english}</p>
                {c.custom === 'address' && <p className="mt-1 text-xs font-bold text-cnred">📍 Add your hotel address</p>}
              </button>
            ))}
          </div>
        )}

        {tab === 'menu' && (
          <div>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: 牛, beef, niu…" className="w-full rounded-xl border-2 border-berkeley-100 bg-white px-4 py-3" aria-label="Search the menu decoder" />
            <div className="mt-3 grid grid-cols-1 gap-2">
              {menu.map((m) => (
                <Phrase key={m.id} item={m} />
              ))}
              {!menu.length && <p className="p-6 text-center text-berkeley-500">No match. Try the character or an English word.</p>}
            </div>
          </div>
        )}

        {tab === 'tips' && (
          <div className="space-y-3">
            {TIPS.map((t) => (
              <div key={t.title} className="rounded-2xl bg-white p-4 ring-1 ring-black/5">
                <p className="font-extrabold text-berkeley">{t.title}</p>
                <p className="mt-1 text-sm">{t.body}</p>
              </div>
            ))}
            <p className="text-center text-xs text-berkeley-500">Tips checked December 2026. Rules change: re-check before you fly.</p>
          </div>
        )}
      </div>
      {card && <FullCard card={card} onClose={() => setCard(null)} />}
    </div>
  )
}
