import { useEffect, useMemo, useRef, useState } from 'react'
import { ALL_ITEMS, UNITS, UNIT_BY_ID, type DialogueLine, type Item } from '../lib/content'
import { buildLesson, type Exercise } from '../lib/lesson'
import { isLearned } from '../lib/srs'
import { markSyllable, syllables, TONE_ARROWS, type Tone } from '../lib/pinyin'
import { playAudio, stopAudio } from '../lib/audio'
import { listenOnce, speechSupported } from '../lib/speech'
import { speechMatches, tilesCorrect } from '../lib/match'
import { dayKey, streak } from '../lib/dates'
import { supabase } from '../lib/supabase'
import { useApp, useProgress } from '../state'
import { Pinyin } from '../components/Pinyin'
import { Button, SpeakerButton } from '../components/ui'
import { Panda } from '../components/Art'

type Feedback = { correct: boolean; skipped?: boolean } | null

const play = (o: Item | DialogueLine, slow = false) => void playAudio(slow ? o.audio_slow ?? o.audio : o.audio, o.tts, slow)

function ItemAnswer({ item }: { item: Item }) {
  return (
    <div className="flex items-center gap-3">
      <SpeakerButton onClick={() => play(item)} />
      <div className="min-w-0">
        <p className="han text-2xl font-bold">{item.hanzi}</p>
        <Pinyin pinyin={item.pinyin} numeric={item.numeric_pinyin} className="text-base" />
        <p className="text-sm opacity-80">{item.english}</p>
      </div>
    </div>
  )
}

function OptionButton({ children, state, onClick, disabled }: { children: React.ReactNode; state: 'idle' | 'right' | 'wrong' | 'dim'; onClick: () => void; disabled?: boolean }) {
  const cls = {
    idle: 'bg-white ring-2 ring-berkeley-100 shadow-[0_4px_0_#dfe8f3] active:translate-y-1 active:shadow-none',
    right: 'bg-jade/10 ring-2 ring-jade text-jade',
    wrong: 'bg-cnred-100 ring-2 ring-cnred text-cnred animate-shake',
    dim: 'bg-white ring-2 ring-berkeley-100 opacity-50',
  }[state]
  return (
    <button data-testid="option" onClick={onClick} disabled={disabled} className={`min-h-14 w-full rounded-2xl px-4 py-3 text-left transition ${cls}`}>
      {children}
    </button>
  )
}

function useOptionState<T>(correct: T, onAnswer: (ok: boolean) => void) {
  const [picked, setPicked] = useState<T | null>(null)
  const pick = (o: T) => {
    if (picked !== null) return
    setPicked(o)
    onAnswer(o === correct)
  }
  const stateOf = (o: T): 'idle' | 'right' | 'wrong' | 'dim' => (picked === null ? 'idle' : o === correct ? 'right' : o === picked ? 'wrong' : 'dim')
  return { picked, pick, stateOf }
}

function Intro({ item }: { item: Item }) {
  useEffect(() => {
    const t = setTimeout(() => play(item), 250)
    return () => clearTimeout(t)
  }, [item])
  return (
    <div className="animate-pop flex flex-col items-center text-center">
      <p className="mb-2 rounded-full bg-gold-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gold-600">New {item.type}</p>
      <p className="han text-6xl font-bold text-berkeley">{item.hanzi}</p>
      <Pinyin pinyin={item.pinyin} numeric={item.numeric_pinyin} className="mt-3 text-2xl" />
      <p className="mt-2 text-xl font-semibold">{item.english}</p>
      {item.literal && <p className="mt-1 text-sm italic text-berkeley-500">literally: “{item.literal}”</p>}
      <div className="mt-5 flex gap-3">
        <SpeakerButton size="lg" onClick={() => play(item)} />
        {item.audio_slow && <SpeakerButton size="lg" slow label="Play slowly" onClick={() => play(item, true)} />}
      </div>
      {item.tip && (
        <div className="mt-6 flex w-full items-start gap-2 rounded-2xl bg-berkeley-100/60 p-3 text-left text-sm">
          <span aria-hidden="true">💡</span>
          <p>{item.tip}</p>
        </div>
      )}
    </div>
  )
}

function En2Zh({ ex, onAnswer }: { ex: Extract<Exercise, { kind: 'en2zh' }>; onAnswer: (ok: boolean) => void }) {
  const { pick, stateOf, picked } = useOptionState(ex.item, onAnswer)
  return (
    <div>
      <p className="text-sm font-bold uppercase tracking-wider text-berkeley-500">How do you say…</p>
      <p className="mt-1 text-2xl font-extrabold text-berkeley">“{ex.item.english}”</p>
      <div className="mt-5 space-y-3">
        {ex.options.map((o) => (
          <OptionButton
            key={o.id}
            state={stateOf(o)}
            onClick={() => {
              play(o)
              pick(o)
            }}
            disabled={picked !== null}
          >
            <span className="han block text-xl font-bold">{o.hanzi}</span>
            <Pinyin pinyin={o.pinyin} numeric={o.numeric_pinyin} className="text-sm" />
          </OptionButton>
        ))}
      </div>
    </div>
  )
}

function Listen({ ex, onAnswer }: { ex: Extract<Exercise, { kind: 'listen' }>; onAnswer: (ok: boolean) => void }) {
  const { pick, stateOf, picked } = useOptionState(ex.item, onAnswer)
  useEffect(() => {
    const t = setTimeout(() => play(ex.item), 250)
    return () => clearTimeout(t)
  }, [ex.item])
  return (
    <div>
      <p className="text-sm font-bold uppercase tracking-wider text-berkeley-500">Listen. What does it mean?</p>
      <div className="mt-4 flex justify-center gap-3">
        <SpeakerButton size="lg" onClick={() => play(ex.item)} />
        {ex.item.audio_slow && <SpeakerButton size="lg" slow label="Play slowly" onClick={() => play(ex.item, true)} />}
      </div>
      <div className="mt-6 space-y-3">
        {ex.options.map((o) => (
          <OptionButton key={o.id} state={stateOf(o)} onClick={() => pick(o)} disabled={picked !== null}>
            <span className="text-lg font-semibold">{o.english}</span>
          </OptionButton>
        ))}
      </div>
    </div>
  )
}

function Sign({ ex, onAnswer }: { ex: Extract<Exercise, { kind: 'sign' }>; onAnswer: (ok: boolean) => void }) {
  const { pick, stateOf, picked } = useOptionState(ex.item, onAnswer)
  return (
    <div>
      <p className="text-sm font-bold uppercase tracking-wider text-berkeley-500">You see this sign. What does it mean?</p>
      <div className="mx-auto mt-4 flex w-fit items-center justify-center rounded-2xl border-4 border-jade bg-jade px-8 py-5 shadow-inner">
        <span className="han text-6xl font-bold text-white">{ex.item.hanzi}</span>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {ex.options.map((o) => (
          <OptionButton key={o.id} state={stateOf(o)} onClick={() => pick(o)} disabled={picked !== null}>
            <span className="text-base font-semibold">{o.english}</span>
          </OptionButton>
        ))}
      </div>
    </div>
  )
}

function ToneLabel({ item, tones }: { item: Item; tones: Tone[] }) {
  const syl = syllables(item.numeric_pinyin)
  const cls = ['', 'text-t1', 'text-t2', 'text-t3', 'text-t4', 'text-t5']
  return (
    <span className="flex items-center gap-3">
      <span className="text-xl font-bold">
        {syl.map((s, i) => (
          <span key={i} className={cls[tones[i]]}>
            {markSyllable(s.base, tones[i])}{' '}
          </span>
        ))}
      </span>
      <span className="text-sm text-berkeley-500">{tones.map((t) => TONE_ARROWS[t]).join('  ')}</span>
    </span>
  )
}

function ToneEx({ ex, onAnswer }: { ex: Extract<Exercise, { kind: 'tone' }>; onAnswer: (ok: boolean) => void }) {
  const correct = ex.options.find((o) => o.join('') === syllables(ex.item.numeric_pinyin).map((s) => s.tone).join(''))!
  const { pick, stateOf, picked } = useOptionState(correct, onAnswer)
  useEffect(() => {
    const t = setTimeout(() => play(ex.item), 250)
    return () => clearTimeout(t)
  }, [ex.item])
  return (
    <div>
      <p className="text-sm font-bold uppercase tracking-wider text-berkeley-500">Tone training: which tones do you hear?</p>
      <div className="mt-3 flex items-center justify-center gap-4">
        <SpeakerButton size="lg" onClick={() => play(ex.item)} />
        {ex.item.audio_slow && <SpeakerButton size="lg" slow label="Play slowly" onClick={() => play(ex.item, true)} />}
        <div>
          <p className="han text-4xl font-bold text-berkeley">{ex.item.hanzi}</p>
          <p className="text-sm text-berkeley-500">{ex.item.english}</p>
        </div>
      </div>
      <div className="mt-6 space-y-3">
        {ex.options.map((o) => (
          <OptionButton key={o.join('')} state={stateOf(o)} onClick={() => pick(o)} disabled={picked !== null}>
            <ToneLabel item={ex.item} tones={o} />
          </OptionButton>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-berkeley-500">
        <span className="text-t1">1 high →</span> · <span className="text-t2">2 rising ↗</span> · <span className="text-t3">3 dip ↘↗</span> · <span className="text-t4">4 falling ↘</span>
      </p>
    </div>
  )
}

function Tiles({ ex, onAnswer, answered }: { ex: Extract<Exercise, { kind: 'tiles' }>; onAnswer: (ok: boolean) => void; answered: boolean }) {
  const [order, setOrder] = useState<number[]>([])
  const toggle = (i: number) => {
    if (answered) return
    setOrder((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]))
  }
  return (
    <div>
      <p className="text-sm font-bold uppercase tracking-wider text-berkeley-500">Build the sentence</p>
      <p className="mt-1 text-2xl font-extrabold text-berkeley">“{ex.item.english}”</p>
      <div className="mt-5 flex min-h-20 flex-wrap content-start gap-2 border-b-2 border-berkeley-100 pb-3" aria-label="Your answer">
        {order.map((i) => (
          <button key={i} onClick={() => toggle(i)} className="rounded-xl bg-white px-3 py-2 text-center ring-2 ring-berkeley shadow-[0_3px_0_#003262]">
            <span className="han block text-lg font-bold">{ex.tiles[i].hanzi}</span>
            <span className="block text-xs">{ex.tiles[i].pinyin}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2" aria-label="Word tiles">
        {ex.shuffled.map((i) => (
          <button
            key={i}
            data-testid="tile"
            onClick={() => toggle(i)}
            disabled={order.includes(i)}
            className="rounded-xl bg-white px-3 py-2 text-center ring-2 ring-berkeley-100 shadow-[0_3px_0_#dfe8f3] disabled:opacity-25"
          >
            <span className="han block text-lg font-bold">{ex.tiles[i].hanzi}</span>
            <span className="block text-xs">{ex.tiles[i].pinyin}</span>
          </button>
        ))}
      </div>
      {!answered && (
        <Button className="mt-6 w-full" disabled={order.length !== ex.tiles.length} onClick={() => onAnswer(tilesCorrect(order, ex.tiles.length) || order.map((i) => ex.tiles[i].hanzi).join('') === ex.tiles.map((t) => t.hanzi).join(''))} data-testid="check">
          Check
        </Button>
      )}
    </div>
  )
}

function Speak({ ex, onAnswer, onSkip, answered }: { ex: Extract<Exercise, { kind: 'speak' }>; onAnswer: (ok: boolean) => void; onSkip: () => void; answered: boolean }) {
  const [state, setState] = useState<'idle' | 'listening' | 'heard'>('idle')
  const [heard, setHeard] = useState('')
  const [tries, setTries] = useState(0)
  const cancel = useRef<() => void>(() => {})
  useEffect(() => () => cancel.current(), [])
  const start = async () => {
    stopAudio()
    setState('listening')
    const l = listenOnce()
    cancel.current = l.cancel
    try {
      const alts = await l.promise
      const m = speechMatches(alts, ex.item.hanzi)
      setHeard(m.best || alts[0] || '')
      setState('heard')
      const n = tries + 1
      setTries(n)
      if (m.ok) onAnswer(true)
      else if (n >= 3) onAnswer(false)
    } catch (e) {
      if (/not-allowed|service-not-allowed/.test((e as Error).message)) localStorage.setItem('ct-speech-off', '1')
      onSkip()
    }
  }
  return (
    <div className="text-center">
      <p className="text-sm font-bold uppercase tracking-wider text-berkeley-500">Say it out loud</p>
      <p className="han mt-3 text-4xl font-bold text-berkeley">{ex.item.hanzi}</p>
      <Pinyin pinyin={ex.item.pinyin} numeric={ex.item.numeric_pinyin} className="mt-2 block text-xl" />
      <p className="mt-1 text-berkeley-500">{ex.item.english}</p>
      <div className="mt-4 flex justify-center gap-3">
        <SpeakerButton onClick={() => play(ex.item)} />
        {ex.item.audio_slow && <SpeakerButton slow label="Play slowly" onClick={() => play(ex.item, true)} />}
      </div>
      {!answered && (
        <>
          <button
            onClick={start}
            disabled={state === 'listening'}
            aria-label="Start speaking"
            className={`mx-auto mt-6 flex h-24 w-24 items-center justify-center rounded-full text-4xl text-white shadow-[0_6px_0_#8e0b20] active:translate-y-1 ${state === 'listening' ? 'animate-pulse bg-cnred' : 'bg-cnred'}`}
          >
            🎙️
          </button>
          <p className="mt-3 text-sm text-berkeley-500">{state === 'listening' ? 'Listening… speak now' : 'Tap the mic and speak'}</p>
          {state === 'heard' && (
            <p className="mt-2 text-sm">
              I heard: <span className="han font-bold">{heard || '…nothing'}</span> – try again ({3 - tries} left)
            </p>
          )}
          <button onClick={onSkip} className="mt-4 text-sm font-semibold text-berkeley-500 underline" data-testid="skip">
            Can't speak now – skip
          </button>
        </>
      )}
    </div>
  )
}

function DialogueEx({ ex, onAnswer }: { ex: Extract<Exercise, { kind: 'dialogue' }>; onAnswer: (ok: boolean) => void }) {
  const { pick, stateOf, picked } = useOptionState(ex.line, onAnswer)
  return (
    <div>
      <p className="text-sm font-bold uppercase tracking-wider text-berkeley-500">Role-play · {ex.dialogueTitle}</p>
      <div className="mt-3 space-y-2">
        {ex.context.map((l) => (
          <div key={l.id} className={`flex ${l.speaker === 'you' ? 'justify-end' : 'justify-start'}`}>
            <button onClick={() => play(l)} className={`max-w-[85%] rounded-2xl px-4 py-2 text-left ${l.speaker === 'you' ? 'bg-berkeley text-white' : 'bg-white ring-1 ring-berkeley-100'}`}>
              <span className="han block text-lg">{l.hanzi} 🔊</span>
              <span className="block text-xs opacity-80">{l.english}</span>
            </button>
          </div>
        ))}
      </div>
      <p className="mt-5 font-bold text-berkeley">What do you say?</p>
      <div className="mt-2 space-y-3">
        {ex.options.map((o) => (
          <OptionButton
            key={o.id}
            state={stateOf(o)}
            onClick={() => {
              play(o)
              pick(o)
            }}
            disabled={picked !== null}
          >
            <span className="han block text-lg font-bold">{o.hanzi}</span>
            <Pinyin pinyin={o.pinyin} numeric={o.numeric_pinyin} className="text-sm" />
            {picked !== null && <span className="block text-xs opacity-80">{o.english}</span>}
          </OptionButton>
        ))}
      </div>
    </div>
  )
}

function correctAnswer(ex: Exercise) {
  if (ex.kind === 'dialogue')
    return (
      <div>
        <p className="han text-xl font-bold">{ex.line.hanzi}</p>
        <Pinyin pinyin={ex.line.pinyin} numeric={ex.line.numeric_pinyin} />
        <p className="text-sm">{ex.line.english}</p>
      </div>
    )
  return <ItemAnswer item={ex.item} />
}

export function LessonScreen({ unitId, nav }: { unitId: string | null; nav: (to: string) => void }) {
  const store = useProgress()
  const { profile } = useApp()
  const unit = unitId ? UNIT_BY_ID[unitId] ?? null : null
  const lesson = useMemo(
    () => buildLesson(unit, store.cards, { now: Date.now(), allItems: ALL_ITEMS, allUnits: UNITS, speechSupported: speechSupported() }),
    // build once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [unitId],
  )
  const [queue, setQueue] = useState<Exercise[]>(lesson.exercises)
  const [pos, setPos] = useState(0)
  const [feedback, setFeedback] = useState<Feedback>(null)
  const [xp, setXp] = useState(0)
  const [right, setRight] = useState(0)
  const [wrong, setWrong] = useState(0)
  const [retried] = useState(() => new Set<Exercise>())
  const [done, setDone] = useState(false)
  const start = useRef(Date.now())
  const ex = queue[pos]

  useEffect(() => () => stopAudio(), [])

  if (!lesson.exercises.length) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center p-6 text-center">
        <Panda size={110} mood="cheer" />
        <h1 className="mt-4 text-2xl font-extrabold text-berkeley">Nothing to review right now!</h1>
        <p className="mt-2 text-berkeley-500">All your cards are fresh. Learn something new instead.</p>
        <Button variant="gold" className="mt-6" onClick={() => nav('/home')}>
          Back home
        </Button>
      </div>
    )
  }

  const answer = (ok: boolean) => {
    if (feedback) return
    setFeedback({ correct: ok })
    if (ok) setRight((n) => n + 1)
    else setWrong((n) => n + 1)
    const firstTry = !retried.has(ex)
    if (ok) setXp((x) => x + (firstTry ? 2 : 1))
    if (ex.kind !== 'intro' && ex.kind !== 'dialogue') store.answer(ex.item.id, ok ? 'good' : 'again')
    if (!ok && firstTry) {
      retried.add(ex)
      setQueue((q) => [...q, ex])
    }
  }

  const finish = () => {
    const minutes = Math.max(1, Math.round((Date.now() - start.current) / 60000))
    const learnedNow = lesson.newItemIds.filter((id) => isLearned(store.cards[id])).length
    const total = xp + 5
    setXp(total)
    store.addActivity({ xp: total, minutes, items_learned: learnedNow })
    void store.sync()
    setDone(true)
  }

  const next = () => {
    setFeedback(null)
    if (pos + 1 >= queue.length) finish()
    else setPos(pos + 1)
  }

  const skip = () => {
    setFeedback({ correct: true, skipped: true })
  }

  const report = async () => {
    const id = ex && ex.kind !== 'dialogue' ? ex.item.id : ex?.kind === 'dialogue' ? ex.line.id : 'unknown'
    const msg = window.prompt('Found a mistake in this card? Describe it (tone, character, translation…):')
    if (!msg?.trim()) return
    const { error } = await supabase.from('reports').insert({ item_id: id, message: msg.trim().slice(0, 1000) })
    window.alert(error ? `Could not send: ${error.message}` : 'Thanks! The report was sent. 谢谢!')
  }

  if (done) {
    const acc = right + wrong ? Math.round((right / (right + wrong)) * 100) : 100
    return (
      <div className="ink-bg flex min-h-dvh flex-col items-center justify-center p-6 text-center">
        <Panda size={140} mood="cheer" className="animate-pop" />
        <h1 className="mt-4 text-3xl font-extrabold text-cnred">太棒了!</h1>
        <p className="text-lg font-bold text-berkeley">Lesson complete</p>
        <div className="mt-6 grid w-full max-w-sm grid-cols-3 gap-3">
          <div className="rounded-2xl bg-gold p-3 text-berkeley">
            <p className="text-2xl font-extrabold" data-testid="lesson-xp">+{xp}</p>
            <p className="text-xs font-bold">XP</p>
          </div>
          <div className="rounded-2xl bg-berkeley p-3 text-white">
            <p className="text-2xl font-extrabold">{acc}%</p>
            <p className="text-xs font-bold">accuracy</p>
          </div>
          <div className="rounded-2xl bg-cnred p-3 text-white">
            <p className="text-2xl font-extrabold">🔥 {streak(store.days)}</p>
            <p className="text-xs font-bold">day streak</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-berkeley-500">
          Today: {store.days[dayKey()]?.xp ?? xp} / {profile?.daily_goal ?? 60} XP
        </p>
        <div className="mt-8 flex w-full max-w-sm flex-col gap-3">
          <Button variant="gold" onClick={() => nav('/home')} data-testid="finish">
            Continue
          </Button>
          {unit && (
            <Button variant="ghost" onClick={() => window.location.reload()}>
              Another lesson
            </Button>
          )}
        </div>
      </div>
    )
  }

  const progress = pos / queue.length
  const answered = feedback !== null
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-paper">
      <div className="flex items-center gap-3 px-4 pt-3 safe-top">
        <button onClick={() => nav('/home')} aria-label="Quit lesson" className="h-10 w-10 rounded-full text-2xl text-berkeley-500">
          ✕
        </button>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-berkeley-100" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${progress * 100}%` }} />
        </div>
        <button onClick={report} aria-label="Report a mistake in this card" className="h-10 w-10 rounded-full text-xl" title="Report a mistake">
          🚩
        </button>
      </div>
      <p className="px-4 pt-1 text-center text-xs font-semibold text-berkeley-500">{unit ? `${unit.emoji} ${unit.title}` : '🔁 Review'}</p>

      <main className="flex-1 px-5 py-5" key={pos}>
        {ex.kind === 'intro' && <Intro item={ex.item} />}
        {ex.kind === 'en2zh' && <En2Zh ex={ex} onAnswer={answer} />}
        {ex.kind === 'listen' && <Listen ex={ex} onAnswer={answer} />}
        {ex.kind === 'sign' && <Sign ex={ex} onAnswer={answer} />}
        {ex.kind === 'tone' && <ToneEx ex={ex} onAnswer={answer} />}
        {ex.kind === 'tiles' && <Tiles ex={ex} onAnswer={answer} answered={answered} />}
        {ex.kind === 'speak' && <Speak ex={ex} onAnswer={answer} onSkip={skip} answered={answered} />}
        {ex.kind === 'dialogue' && <DialogueEx ex={ex} onAnswer={answer} />}
      </main>

      <footer className={`sticky bottom-0 px-5 pb-4 pt-4 safe-bottom ${feedback ? (feedback.correct ? 'bg-jade/15' : 'bg-cnred-100') : ''}`}>
        {feedback && !feedback.skipped && (
          <div className={`animate-pop mb-3 ${feedback.correct ? 'text-jade' : 'text-cnred'}`} role="status">
            <p className="text-lg font-extrabold">{feedback.correct ? ['太好了! Great!', '对! Correct!', '很好! Nice!'][pos % 3] : 'Not quite. Correct answer:'}</p>
            {!feedback.correct && <div className="mt-2 text-ink">{correctAnswer(ex)}</div>}
            {feedback.correct && ex.kind !== 'intro' && ex.kind !== 'dialogue' && <p className="text-sm text-ink">{ex.item.hanzi} · {ex.item.english}</p>}
          </div>
        )}
        {ex.kind === 'intro' ? (
          <Button
            variant="primary"
            className="w-full text-lg"
            onClick={() => {
              setXp((x) => x + 1)
              next()
            }}
            data-testid="continue-btn"
          >
            Got it →
          </Button>
        ) : (
          feedback && (
            <Button variant={feedback.correct ? 'success' : 'danger'} className="w-full text-lg" onClick={next} data-testid="continue-btn" autoFocus>
              Continue →
            </Button>
          )
        )}
      </footer>
    </div>
  )
}
