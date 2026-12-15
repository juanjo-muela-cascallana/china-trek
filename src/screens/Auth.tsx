import { useState, type FormEvent } from 'react'
import { supabase, withTimeout } from '../lib/supabase'
import { useApp } from '../state'
import { Button } from '../components/ui'
import { Lantern, Panda, Skyline } from '../components/Art'
import { daysUntil } from '../lib/dates'
import { TRIP_DATE } from '../lib/config'

export const AVATARS = ['🐼', '🐉', '🐯', '🦊', '🐻', '🐨', '🐵', '🦁', '🐸', '🐧', '🦄', '🐙', '🥟', '🌶️', '🍜', '🧋', '🏮', '⛰️', '🚄', '🐻‍❄️']

function friendlyError(msg: string): string {
  if (/invalid invite code/i.test(msg)) return 'That invite code is not valid. Ask the trek organiser for the code.'
  if (/invalid login credentials/i.test(msg)) return 'Wrong email or password.'
  if (/already registered|already exists/i.test(msg)) return 'This email already has an account. Use "Log in".'
  if (/password/i.test(msg) && /6/.test(msg)) return 'The password needs at least 6 characters.'
  if (/rate limit/i.test(msg)) return 'Too many tries. Wait a minute and try again.'
  if (/fetch|network|timed out/i.test(msg)) return 'No connection. Check your internet and try again.'
  return msg
}

function AvatarPicker({ value, onChange }: { value: string; onChange: (a: string) => void }) {
  return (
    <div className="grid grid-cols-10 gap-1" role="radiogroup" aria-label="Avatar">
      {AVATARS.map((a) => (
        <button
          key={a}
          type="button"
          role="radio"
          aria-checked={value === a}
          aria-label={`Avatar ${a}`}
          onClick={() => onChange(a)}
          className={`aspect-square rounded-xl text-xl ${value === a ? 'bg-gold ring-2 ring-berkeley' : 'bg-berkeley-100/60'}`}
        >
          {a}
        </button>
      ))}
    </div>
  )
}

const input = 'w-full rounded-xl border-2 border-berkeley-100 bg-white px-4 py-3 text-base outline-none focus:border-berkeley'

export function AuthScreen({ onOpenKit }: { onOpenKit: () => void }) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState('🐼')
  const [code, setCode] = useState(() => new URLSearchParams(window.location.search).get('code') ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { reloadProfile } = useApp()
  const days = daysUntil(TRIP_DATE)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (mode === 'signup') {
        if (!name.trim()) throw new Error('Please enter a display name.')
        const { data: ok, error: e1 } = await withTimeout(supabase.rpc('check_invite', { code }), 12000, 'Checking code')
        if (e1) throw new Error(e1.message)
        if (!ok) throw new Error('invalid invite code')
        const { data, error: e2 } = await withTimeout(supabase.auth.signUp({ email: email.trim(), password }), 15000, 'Sign up')
        if (e2) throw new Error(e2.message)
        if (!data.session) {
          // email confirmation is on for some reason: try to log in directly
          const { error: e3 } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
          if (e3) throw new Error('Account created. Please confirm your email, then log in.')
        }
        const { error: e4 } = await withTimeout(supabase.rpc('join_group', { code, p_display_name: name.trim(), p_avatar: avatar }), 12000, 'Joining group')
        if (e4) throw new Error(e4.message)
        await reloadProfile()
      } else {
        const { error: e5 } = await withTimeout(supabase.auth.signInWithPassword({ email: email.trim(), password }), 15000, 'Log in')
        if (e5) throw new Error(e5.message)
      }
    } catch (err) {
      setError(friendlyError((err as Error).message))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="ink-bg min-h-dvh">
      <div className="relative overflow-hidden bg-berkeley px-6 pb-14 pt-10 text-white safe-top">
        <Lantern size={30} className="animate-sway absolute left-5 top-0" />
        <Lantern size={24} className="animate-sway absolute right-8 top-0 [animation-delay:1s]" />
        <div className="mx-auto flex max-w-md flex-col items-center text-center">
          <Panda size={110} mood="cheer" />
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
            Haas <span className="text-gold">China Trek</span>
          </h1>
          <p className="han mt-1 text-lg text-gold-100">中国之旅 · 加油!</p>
          <p className="mt-2 text-sm text-berkeley-100">
            15 minutes a day of travel Mandarin. <b className="text-gold">{days} days</b> to Beijing.
          </p>
        </div>
        <Skyline city="Beijing" className="pointer-events-none absolute bottom-0 left-0 h-12 w-full text-white/10" />
      </div>

      <div className="mx-auto max-w-md px-5 py-6">
        <div className="mb-5 grid grid-cols-2 rounded-2xl bg-berkeley-100/60 p-1" role="tablist">
          {(['signup', 'login'] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m)
                setError('')
              }}
              className={`rounded-xl py-2.5 font-bold ${mode === m ? 'bg-white text-berkeley shadow' : 'text-berkeley-500'}`}
            >
              {m === 'signup' ? 'Sign up' : 'Log in'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === 'signup' && (
            <>
              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-berkeley">Group invite code</span>
                <input className={`${input} uppercase tracking-widest`} value={code} onChange={(e) => setCode(e.target.value)} placeholder="PANDA-XXXXX" required autoCapitalize="characters" autoComplete="off" name="invite" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-berkeley">Display name</span>
                <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Juanjo" maxLength={40} required name="displayName" />
              </label>
              <div>
                <span className="mb-1 block text-sm font-semibold text-berkeley">Avatar</span>
                <AvatarPicker value={avatar} onChange={setAvatar} />
              </div>
            </>
          )}
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-berkeley">Email</span>
            <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" name="email" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-berkeley">Password</span>
            <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} name="password" />
          </label>
          {error && (
            <p role="alert" className="rounded-xl bg-cnred-100 px-4 py-3 text-sm font-medium text-cnred">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full text-lg" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signup' ? 'Join the trek 🚀' : 'Log in'}
          </Button>
        </form>

        <button onClick={onOpenKit} className="mt-6 w-full rounded-2xl border-2 border-dashed border-gold-600 bg-gold-100 px-4 py-3 text-left">
          <span className="font-bold text-berkeley">🧳 Survival kit – no login needed</span>
          <span className="block text-sm text-berkeley-500">Phrasebook, "show the driver" cards, menu decoder. Works offline.</span>
        </button>
      </div>
    </div>
  )
}

/** For accounts that exist but have no group yet (e.g. log in with a new email). */
export function JoinGroupScreen() {
  const { reloadProfile, signOut, session } = useApp()
  const [code, setCode] = useState('')
  const [name, setName] = useState(session?.user.email?.split('@')[0] ?? '')
  const [avatar, setAvatar] = useState('🐼')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error: err } = await supabase.rpc('join_group', { code, p_display_name: name.trim(), p_avatar: avatar })
    setBusy(false)
    if (err) setError(friendlyError(err.message))
    else await reloadProfile()
  }

  return (
    <div className="ink-bg mx-auto min-h-dvh max-w-md px-5 py-10">
      <div className="flex flex-col items-center text-center">
        <Panda size={90} mood="think" />
        <h1 className="mt-3 text-2xl font-extrabold text-berkeley">Join your trek group</h1>
        <p className="mt-1 text-sm text-berkeley-500">Enter the invite code from the organiser.</p>
      </div>
      <form onSubmit={submit} className="mt-6 space-y-3">
        <input className={`${input} uppercase tracking-widest`} value={code} onChange={(e) => setCode(e.target.value)} placeholder="PANDA-XXXXX" required aria-label="Invite code" />
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Display name" required maxLength={40} aria-label="Display name" />
        <AvatarPicker value={avatar} onChange={setAvatar} />
        {error && <p role="alert" className="rounded-xl bg-cnred-100 px-4 py-3 text-sm text-cnred">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Joining…' : 'Join'}
        </Button>
      </form>
      <button onClick={() => void signOut()} className="mt-6 w-full text-sm text-berkeley-500 underline">
        Log out
      </button>
    </div>
  )
}
