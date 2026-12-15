import { Component, useEffect, type ReactNode } from 'react'
import { AppProvider, useApp, useRoute } from './state'
import { AuthScreen, JoinGroupScreen } from './screens/Auth'
import { HomeScreen } from './screens/Home'
import { LessonScreen } from './screens/Lesson'
import { LeaderboardScreen } from './screens/Leaderboard'
import { ProfileScreen } from './screens/Profile'
import { SurvivalScreen } from './screens/Survival'
import { Button, Spinner } from './components/ui'
import { Panda } from './components/Art'
import { unlockAudio } from './lib/audio'

const TABS = [
  { to: '/home', icon: '🗺️', label: 'Learn' },
  { to: '/board', icon: '🏆', label: 'Friends' },
  { to: '/kit', icon: '🧳', label: 'Kit' },
  { to: '/me', icon: '🐼', label: 'Me' },
]

function TabBar({ route, nav }: { route: string; nav: (to: string) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/95 backdrop-blur safe-bottom" aria-label="Main">
      <div className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map((t) => {
          const active = route.startsWith(t.to)
          return (
            <button key={t.to} onClick={() => nav(t.to)} aria-current={active ? 'page' : undefined} className={`flex flex-col items-center gap-0.5 py-2 text-xs font-bold ${active ? 'text-berkeley' : 'text-berkeley-500/70'}`}>
              <span className={`text-2xl transition ${active ? 'scale-110' : 'grayscale-[60%]'}`}>{t.icon}</span>
              {t.label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

function Shell() {
  const { session, authReady, profileState, profileError, reloadProfile, signOut } = useApp()
  const [route, nav] = useRoute()

  if (route === '/kit' && !session) return <SurvivalScreen loggedIn={false} onBack={() => nav('/home')} />
  if (!authReady) return <Spinner label="Starting…" />
  if (!session) return <AuthScreen onOpenKit={() => nav('/kit')} />
  if (profileState === 'missing') return <JoinGroupScreen />
  if (profileState === 'error')
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center p-6 text-center">
        <Panda mood="sad" size={100} />
        <p className="mt-3 font-bold text-berkeley">Could not load your profile.</p>
        <p className="text-sm text-berkeley-500">{profileError}</p>
        <Button className="mt-4" onClick={() => void reloadProfile()}>
          Try again
        </Button>
        <button className="mt-4 text-sm underline" onClick={() => void signOut()}>
          Log out
        </button>
      </div>
    )
  if (profileState !== 'ready') return <Spinner label="Loading your trek…" />

  const lesson = route.match(/^\/lesson\/(u\d\d)/)
  if (lesson) return <LessonScreen key={lesson[1]} unitId={lesson[1]} nav={nav} />
  if (route === '/review') return <LessonScreen key="review" unitId={null} nav={nav} />

  return (
    <>
      {route.startsWith('/board') ? <LeaderboardScreen /> : route.startsWith('/kit') ? <SurvivalScreen loggedIn onBack={() => nav('/home')} /> : route.startsWith('/me') ? <ProfileScreen /> : <HomeScreen nav={nav} />}
      <TabBar route={route} nav={nav} />
    </>
  )
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (this.state.error)
      return (
        <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center p-6 text-center">
          <Panda mood="sad" size={100} />
          <p className="mt-3 text-lg font-bold text-berkeley">Oops, something broke.</p>
          <p className="mt-1 text-sm text-berkeley-500">{this.state.error.message}</p>
          <Button
            className="mt-5"
            onClick={() => {
              window.location.hash = '/home'
              window.location.reload()
            }}
          >
            Reload the app
          </Button>
        </div>
      )
    return this.props.children
  }
}

export default function App() {
  useEffect(() => {
    const unlock = () => unlockAudio()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])
  return (
    <ErrorBoundary>
      <AppProvider>
        <Shell />
      </AppProvider>
    </ErrorBoundary>
  )
}
