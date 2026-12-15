import { useMemo, useState } from 'react'
import { ALL_ITEMS, UNITS } from '../lib/content'
import { isLearned, isMastered } from '../lib/srs'
import { prefetchAudio } from '../lib/audio'
import { streak } from '../lib/dates'
import { supabase } from '../lib/supabase'
import { useApp, useProgress } from '../state'
import { AVATARS } from './Auth'
import { Header } from './Home'
import { Button, Card } from '../components/ui'

const GOALS = [
  { xp: 30, label: 'Casual · ~7 min' },
  { xp: 60, label: 'Regular · ~15 min' },
  { xp: 90, label: 'Serious · ~20 min' },
  { xp: 120, label: 'Intense · ~30 min' },
]

export function ProfileScreen() {
  const { profile, setProfile, signOut, session } = useApp()
  const p = useProgress()
  const [dl, setDl] = useState<string>('')
  const [msg, setMsg] = useState('')
  const stats = useMemo(() => {
    const cards = Object.values(p.cards)
    const xp = Object.values(p.days).reduce((s, d) => s + d.xp, 0)
    const minutes = Object.values(p.days).reduce((s, d) => s + d.minutes, 0)
    return { learned: cards.filter(isLearned).length, mastered: cards.filter(isMastered).length, xp, minutes, days: Object.values(p.days).filter((d) => d.xp > 0).length }
  }, [p.cards, p.days])

  if (!profile) return null

  const update = async (patch: Partial<typeof profile>) => {
    setMsg('')
    const { error } = await supabase.from('profiles').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', profile.id)
    if (error) setMsg(`Could not save: ${error.message}`)
    else setProfile({ ...profile, ...patch })
  }

  const download = async () => {
    const paths = ALL_ITEMS.flatMap((i) => [i.audio, ...(i.audio_slow ? [i.audio_slow] : [])]).concat(UNITS.flatMap((u) => u.dialogues.flatMap((d) => d.lines.map((l) => l.audio))))
    await prefetchAudio(paths, (d, t) => setDl(`${d} / ${t}`))
    setDl('done')
  }

  const reset = async () => {
    if (!window.confirm('Reset ALL your word progress? Your streak and XP history stay. This can not be undone.')) return
    try {
      await p.resetItems()
      setMsg('Progress reset.')
    } catch (e) {
      setMsg(`Reset failed: ${(e as Error).message}`)
    }
  }

  return (
    <div className="ink-bg min-h-dvh pb-28">
      <Header />
      <div className="mx-auto max-w-md space-y-4 px-4 pt-5">
        <Card>
          <div className="flex items-center gap-3">
            <span className="text-5xl">{profile.avatar}</span>
            <div>
              <p className="text-xl font-extrabold text-berkeley">{profile.display_name}</p>
              <p className="text-xs text-berkeley-500">{session?.user.email}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[
              ['Learned', stats.learned],
              ['Mastered', stats.mastered],
              ['Streak', `🔥${streak(p.days)}`],
              ['Total XP', stats.xp],
              ['Minutes', stats.minutes],
              ['Active days', stats.days],
            ].map(([l, v]) => (
              <div key={l} className="rounded-2xl bg-berkeley-100/50 p-2">
                <p className="text-lg font-extrabold text-berkeley" data-testid={`stat-${String(l).toLowerCase().replace(' ', '-')}`}>{v}</p>
                <p className="text-[11px] font-semibold text-berkeley-500">{l}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-berkeley-500">
            Sync: {p.syncState === 'idle' ? (p.pendingCount() ? `${p.pendingCount()} changes waiting` : '✅ all saved to the cloud') : p.syncState}
          </p>
        </Card>

        <Card>
          <h2 className="font-extrabold text-berkeley">Daily goal</h2>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {GOALS.map((g) => (
              <button key={g.xp} onClick={() => void update({ daily_goal: g.xp })} className={`rounded-xl px-3 py-2 text-left text-sm ${profile.daily_goal === g.xp ? 'bg-berkeley text-white' : 'bg-berkeley-100/60 text-berkeley'}`}>
                <b>{g.xp} XP</b>
                <span className="block text-xs opacity-80">{g.label}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="font-extrabold text-berkeley">Avatar</h2>
          <div className="mt-2 grid grid-cols-10 gap-1">
            {AVATARS.map((a) => (
              <button key={a} aria-label={`Avatar ${a}`} onClick={() => void update({ avatar: a })} className={`aspect-square rounded-lg text-xl ${profile.avatar === a ? 'bg-gold' : ''}`}>
                {a}
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="font-extrabold text-berkeley">Offline audio</h2>
          <p className="mt-1 text-sm text-berkeley-500">Download all ~1,200 audio clips (≈18 MB) so lessons work in the metro, on the train or in the mountains.</p>
          <Button variant="ghost" className="mt-3 w-full" onClick={() => void download()} disabled={!!dl && dl !== 'done'}>
            {dl === 'done' ? '✅ Audio saved for offline' : dl ? `Downloading… ${dl}` : '⬇️ Download audio'}
          </Button>
        </Card>

        {msg && <p className="rounded-xl bg-gold-100 p-3 text-sm">{msg}</p>}

        <div className="space-y-2">
          <Button variant="ghost" className="w-full" onClick={() => void signOut()}>
            Log out
          </Button>
          <Button variant="danger" className="w-full" onClick={() => void reset()}>
            Reset word progress
          </Button>
        </div>
        <p className="pt-2 text-center text-[11px] text-berkeley-500">Haas China Trek · unofficial student project · not affiliated with UC Berkeley</p>
      </div>
    </div>
  )
}
