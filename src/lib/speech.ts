/** Speech recognition (Chrome: webkitSpeechRecognition with zh-CN). */

type Rec = {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  continuous: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}

function ctor(): (new () => Rec) | null {
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function speechSupported(): boolean {
  if (typeof window === 'undefined') return false
  if (localStorage.getItem('ct-speech-off') === '1') return false
  return !!ctor()
}

/** Listen once; resolves with all alternatives (may be empty). */
export function listenOnce(timeoutMs = 7000): { promise: Promise<string[]>; cancel: () => void } {
  const C = ctor()
  if (!C) return { promise: Promise.reject(new Error('not supported')), cancel: () => {} }
  const r = new C()
  r.lang = 'zh-CN'
  r.interimResults = false
  r.maxAlternatives = 5
  r.continuous = false
  let timer: ReturnType<typeof setTimeout>
  const promise = new Promise<string[]>((resolve, reject) => {
    const alts: string[] = []
    r.onresult = (e) => {
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i]
        for (let j = 0; j < res.length; j++) alts.push(res[j].transcript)
      }
    }
    r.onerror = (e) => {
      clearTimeout(timer)
      if (e.error === 'no-speech' || e.error === 'aborted') resolve(alts)
      else reject(new Error(e.error))
    }
    r.onend = () => {
      clearTimeout(timer)
      resolve(alts)
    }
    try {
      r.start()
    } catch (err) {
      reject(err as Error)
    }
    timer = setTimeout(() => r.stop(), timeoutMs)
  })
  return { promise, cancel: () => r.abort() }
}
