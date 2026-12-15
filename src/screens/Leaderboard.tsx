import { useCallback, useEffect, useState } from 'react'
import { supabase, withTimeout } from '../lib/supabase'
import { addDays, dayKey, streak, weekStart } from '../lib/dates'
import { useApp } from '../state'
import { Header } from './Home'
import { Button, Spinner } from '../components/ui'
import { Panda } from '../components/Art'

interface Row {
  id: string
  name: string
  avatar: string
  weekXp: number
  streak: number
  learned: number
  totalXp: number
}

export function LeaderboardScreen() {
  const { profile, session } = useApp()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'week' | 'streak' | 'words'>('week')

  const load = useCallback(async () => {
    setError('')
    try {
      const since = addDays(dayKey(), -400)
      const [p, a] = await withTimeout(
        Promise.all([
          supabase.from('profiles').select('id,display_name,avatar').eq('group_id', profile?.group_id ?? ''),
          supabase.from('daily_activity').select('user_id,day,xp,items_learned').gte('day', since).limit(10000),
        ]),
        12000,
        'Loading leaderboard',
      )
      if (p.error) throw new Error(p.error.message)
      if (a.error) throw new Error(a.error.message)
      const ws = weekStart()
      const out: Row[] = (p.data ?? []).map((pr) => {
        const mine = (a.data ?? []).filter((r) => r.user_id === pr.id)
        const days = Object.fromEntries(mine.map((r) => [r.day, { xp: r.xp }]))
        return {
          id: pr.id,
          name: pr.display_name,
          avatar: pr.avatar,
          weekXp: mine.filter((r) => r.day >= ws).reduce((s, r) => s + r.xp, 0),
          streak: streak(days),
          learned: mine.reduce((s, r) => s + r.items_learned, 0),
          totalXp: mine.reduce((s, r) => s + r.xp, 0),
        }
      })
      setRows(out)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [profile?.group_id])

  useEffect(() => {
    void load()
  }, [load])

  const sorted = rows
    ? [...rows].sort((x, y) => (tab === 'week' ? y.weekXp - x.weekXp : tab === 'streak' ? y.streak - x.streak : y.learned - x.learned) || y.totalXp - x.totalXp)
    : []
  const medal = ['🥇', '🥈', '🥉']
  const val = (r: Row) => (tab === 'week' ? `${r.weekXp} XP` : tab === 'streak' ? `🔥 ${r.streak}` : `${r.learned} words`)

  return (
    <div className="ink-bg min-h-dvh pb-28">
      <Header />
      <div className="mx-auto max-w-md px-4">
        <h1 className="mt-5 text-center text-2xl font-extrabold text-berkeley">Trek leaderboard 🏆</h1>
        <p className="text-center text-xs text-berkeley-500">Weekly XP resets every Monday.</p>
        <div className="mt-4 grid grid-cols-3 rounded-2xl bg-berkeley-100/60 p-1" role="tablist">
          {(
            [
              ['week', 'This week'],
              ['streak', 'Streak'],
              ['words', 'Words'],
            ] as const
          ).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-xl py-2 text-sm font-bold ${tab === k ? 'bg-white text-berkeley shadow' : 'text-berkeley-500'}`}>
              {l}
            </button>
          ))}
        </div>
        {error && (
          <div className="mt-6 rounded-2xl bg-cnred-100 p-4 text-center text-cnred" role="alert">
            <p className="font-semibold">Could not load the leaderboard.</p>
            <p className="text-sm">{error}</p>
            <Button variant="ghost" className="mt-3" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        )}
        {!rows && !error && <Spinner />}
        {rows && (
          <ol className="mt-4 space-y-2" data-testid="leaderboard">
            {sorted.map((r, i) => (
              <li key={r.id} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${r.id === session?.user.id ? 'bg-gold-100 ring-2 ring-gold' : 'bg-white ring-1 ring-black/5'}`}>
                <span className="w-7 text-center text-lg font-extrabold text-berkeley">{medal[i] ?? i + 1}</span>
                <span className="text-2xl">{r.avatar}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {r.name} {r.id === session?.user.id && <span className="text-xs text-berkeley-500">(you)</span>}
                </span>
                <span className="font-extrabold text-berkeley">{val(r)}</span>
              </li>
            ))}
          </ol>
        )}
        {rows && rows.length <= 1 && (
          <div className="mt-6 flex flex-col items-center text-center">
            <Panda size={80} mood="think" />
            <p className="mt-2 text-sm text-berkeley-500">Only you so far. Share the app link and invite code with your trek friends!</p>
          </div>
        )}
      </div>
    </div>
  )
}
