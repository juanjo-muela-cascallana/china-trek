import { useMemo } from 'react'
import { CITIES, CITY_INFO, UNITS, type City } from '../lib/content'
import { nextUnit, unitProgress } from '../lib/lesson'
import { dueCount, isLearned } from '../lib/srs'
import { dayKey, daysUntil, streak } from '../lib/dates'
import { TRIP_DATE } from '../lib/config'
import { useApp, useProgress } from '../state'
import { Button, Ring } from '../components/ui'
import { Lantern, Panda, Skyline } from '../components/Art'

export function Header() {
  const { profile } = useApp()
  const p = useProgress()
  const today = p.days[dayKey()]
  const goal = profile?.daily_goal ?? 60
  const s = streak(p.days)
  const days = daysUntil(TRIP_DATE)
  return (
    <header className="relative overflow-hidden bg-berkeley px-4 pb-5 text-white safe-top">
      <Lantern size={22} className="animate-sway absolute right-3 top-0 opacity-90" />
      <div className="mx-auto flex max-w-md items-center gap-3 pt-2">
        <div className="text-3xl" aria-hidden="true">{profile?.avatar ?? '🐼'}</div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-berkeley-100">你好, {profile?.display_name ?? 'friend'}!</p>
          <p className="text-lg font-extrabold leading-tight">
            <span className="text-gold">{days}</span> days to China ✈️
          </p>
        </div>
        <div className="flex flex-col items-center" title="Streak" aria-label={`Streak ${s} days`}>
          <span className={`text-2xl ${s > 0 ? '' : 'grayscale opacity-60'}`}>🔥</span>
          <span className="text-sm font-bold" data-testid="streak">{s}</span>
        </div>
        <Ring value={(today?.xp ?? 0) / goal} size={58}>
          <div className="text-center leading-none">
            <div className="text-sm font-extrabold" data-testid="today-xp">{today?.xp ?? 0}</div>
            <div className="text-[10px] text-berkeley-100">/{goal} XP</div>
          </div>
        </Ring>
      </div>
      {p.syncState === 'offline' && <p className="mx-auto mt-2 max-w-md rounded-lg bg-white/10 px-3 py-1 text-xs">📴 Offline – progress is saved on this device and will sync later.</p>}
      {p.syncState === 'error' && <p className="mx-auto mt-2 max-w-md rounded-lg bg-cnred/80 px-3 py-1 text-xs">⚠️ Sync problem: {p.syncError}. Your progress is safe on this device.</p>}
    </header>
  )
}

function UnitNode({ idx, unitId, onOpen, isNext }: { idx: number; unitId: string; onOpen: () => void; isNext: boolean }) {
  const p = useProgress()
  const unit = UNITS.find((u) => u.id === unitId)!
  const prog = unitProgress(unit, p.cards)
  const done = prog >= 1
  const offset = [0, 40, 60, 40, 0, -40, -60, -40][idx % 8]
  return (
    <div className="flex flex-col items-center" style={{ transform: `translateX(${offset}px)` }}>
      <button
        onClick={onOpen}
        aria-label={`Unit ${unit.number}: ${unit.title}, ${Math.round(prog * 100)}% learned`}
        className={`relative flex h-20 w-20 items-center justify-center rounded-full text-3xl transition active:translate-y-1 ${
          done ? 'bg-gold shadow-[0_5px_0_#d99a00]' : isNext ? 'bg-cnred shadow-[0_5px_0_#8e0b20] ring-4 ring-gold/60' : 'bg-white shadow-[0_5px_0_#dfe8f3] ring-1 ring-berkeley-100'
        }`}
      >
        <Ring value={prog} size={80} stroke={5} color={done ? '#003262' : '#fdb515'}>
          <span>{unit.emoji}</span>
        </Ring>
        {isNext && <span className="absolute -top-3 rounded-full bg-berkeley px-2 py-0.5 text-[10px] font-bold uppercase text-gold">Next</span>}
      </button>
      <p className="mt-2 w-36 text-center text-xs font-semibold leading-tight text-berkeley">
        {unit.number}. {unit.title}
      </p>
    </div>
  )
}

function CityBanner({ city }: { city: City }) {
  const info = CITY_INFO[city]
  return (
    <div className="relative my-4 overflow-hidden rounded-3xl bg-berkeley px-5 py-4 text-white">
      <Skyline city={city} className="pointer-events-none absolute bottom-0 right-0 h-16 w-2/3 text-white/15" />
      <p className="text-xs font-bold uppercase tracking-widest text-gold">Stop {CITIES.indexOf(city) + 1}</p>
      <p className="text-xl font-extrabold">
        {city} <span className="han font-normal text-gold-100">{info.hanzi}</span>
      </p>
      <p className="text-xs text-berkeley-100">{info.blurb}</p>
    </div>
  )
}

export function HomeScreen({ nav }: { nav: (to: string) => void }) {
  const p = useProgress()
  const now = Date.now()
  const next = nextUnit(UNITS, p.cards)
  const due = dueCount(p.cards, now)
  const learned = useMemo(() => Object.values(p.cards).filter(isLearned).length, [p.cards])
  const byCity = CITIES.map((c) => ({ city: c, units: UNITS.filter((u) => u.city === c) }))
  let idx = 0
  return (
    <div className="ink-bg pb-28">
      <Header />
      <div className="mx-auto max-w-md px-4">
        <div className="-mt-3 rounded-3xl bg-white p-4 shadow-lg ring-1 ring-black/5">
          <div className="flex items-center gap-3">
            <Panda size={64} mood={learned ? 'happy' : 'cheer'} />
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-berkeley-500">Up next</p>
              <p className="font-extrabold text-berkeley">
                {next.emoji} Unit {next.number}: {next.title}
              </p>
              <p className="text-xs text-berkeley-500">{learned} of {UNITS.reduce((a, u) => a + u.items.length, 0)} words & phrases learned</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="gold" onClick={() => nav(`/lesson/${next.id}`)} data-testid="continue">
              Continue ▶
            </Button>
            <Button variant="ghost" onClick={() => nav('/review')} disabled={due === 0} data-testid="review-btn">
              Review {due > 0 ? `(${due})` : '✓'}
            </Button>
          </div>
        </div>

        <h2 className="mt-6 text-center text-sm font-bold uppercase tracking-widest text-berkeley-500">Your route</h2>
        {byCity.map(({ city, units }) => (
          <section key={city}>
            <CityBanner city={city} />
            <div className="flex flex-col items-center gap-6 py-2">
              {units.map((u) => (
                <UnitNode key={u.id} idx={idx++} unitId={u.id} isNext={u.id === next.id} onOpen={() => nav(`/lesson/${u.id}`)} />
              ))}
            </div>
          </section>
        ))}
        <div className="my-8 text-center">
          <Panda size={80} mood="cheer" className="mx-auto" />
          <p className="mt-2 font-extrabold text-berkeley">20 March 2027 · 北京见!</p>
          <p className="text-xs text-berkeley-500">See you in Beijing!</p>
        </div>
      </div>
    </div>
  )
}
