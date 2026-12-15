import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, withTimeout, type Profile } from './lib/supabase'
import { ProgressStore, supabaseRemote } from './lib/progress'

interface AppState {
  session: Session | null
  authReady: boolean
  profile: Profile | null
  profileState: 'none' | 'loading' | 'ready' | 'missing' | 'error'
  profileError: string
  store: ProgressStore | null
  reloadProfile: () => Promise<void>
  setProfile: (p: Profile) => void
  signOut: () => Promise<void>
}

const Ctx = createContext<AppState | null>(null)
const PROFILE_CACHE = 'ct-profile'

export function AppProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [profile, setProfileState] = useState<Profile | null>(null)
  const [profileState, setPS] = useState<AppState['profileState']>('none')
  const [profileError, setProfileError] = useState('')
  const [store, setStore] = useState<ProgressStore | null>(null)

  useEffect(() => {
    let alive = true
    supabase.auth
      .getSession()
      .then(({ data }) => alive && setSession(data.session))
      .finally(() => alive && setAuthReady(true))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => {
      alive = false
      data.subscription.unsubscribe()
    }
  }, [])

  const uid = session?.user.id ?? null

  const setProfile = useCallback((p: Profile) => {
    setProfileState(p)
    setPS('ready')
    localStorage.setItem(PROFILE_CACHE, JSON.stringify(p))
  }, [])

  const reqId = useRef(0)
  const reloadProfile = useCallback(async () => {
    // read the session now (not from a closure): called right after sign-up too
    const { data: sess } = await supabase.auth.getSession()
    const id = sess.session?.user.id
    if (!id) return
    const req = ++reqId.current
    setPS((s) => (s === 'ready' ? s : 'loading'))
    try {
      const { data, error } = await withTimeout(supabase.from('profiles').select('id,display_name,avatar,group_id,daily_goal').eq('id', id).maybeSingle(), 10000, 'Loading profile')
      if (req !== reqId.current) return // a newer request is running
      if (error) throw new Error(error.message)
      if (!data || !data.group_id) {
        setProfileState(null)
        setPS('missing')
        return
      }
      setProfile(data as Profile)
    } catch (e) {
      if (req !== reqId.current) return
      // offline: use the cached profile so the app still works
      const cached = localStorage.getItem(PROFILE_CACHE)
      const p = cached ? (JSON.parse(cached) as Profile) : null
      if (p && p.id === id) {
        setProfileState(p)
        setPS('ready')
      } else {
        setProfileError((e as Error).message)
        setPS('error')
      }
    }
  }, [setProfile])

  useEffect(() => {
    if (!uid) {
      setProfileState(null)
      setPS('none')
      setStore(null)
      return
    }
    void reloadProfile()
    const s = new ProgressStore(uid, supabaseRemote(supabase))
    setStore(s)
    void s.load().then(() => s.sync())
    const online = () => void s.sync()
    const visible = () => document.visibilityState === 'visible' && void s.sync()
    window.addEventListener('online', online)
    document.addEventListener('visibilitychange', visible)
    return () => {
      window.removeEventListener('online', online)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [uid, reloadProfile])

  const signOut = useCallback(async () => {
    if (store) await store.sync()
    localStorage.removeItem(PROFILE_CACHE)
    await supabase.auth.signOut()
  }, [store])

  const value = useMemo(
    () => ({ session, authReady, profile, profileState, profileError, store, reloadProfile, setProfile, signOut }),
    [session, authReady, profile, profileState, profileError, store, reloadProfile, setProfile, signOut],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp(): AppState {
  const c = useContext(Ctx)
  if (!c) throw new Error('useApp outside provider')
  return c
}

const EMPTY = new ProgressStore('none', null)

/** Re-render when progress changes. */
export function useProgress(): ProgressStore {
  const { store } = useApp()
  const s = store ?? EMPTY
  useSyncExternalStore(s.subscribe, s.getVersion)
  return s
}

/** Tiny hash router: #/home, #/lesson/u01, #/review, #/board, #/kit, #/me */
export function useRoute(): [string, (to: string) => void] {
  const get = () => window.location.hash.replace(/^#/, '') || '/home'
  const [route, setRoute] = useState(get)
  useEffect(() => {
    const on = () => {
      setRoute(get())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const nav = useCallback((to: string) => {
    window.location.hash = to
  }, [])
  return [route, nav]
}
