/** Audio: pre-generated MP3 first, Web Speech API as fallback. */

const BASE = import.meta.env.BASE_URL
let player: HTMLAudioElement | null = null
let unlocked = false

function getPlayer(): HTMLAudioElement {
  if (!player) {
    player = new Audio()
    player.preload = 'auto'
  }
  return player
}

function silentWav(): string {
  const n = 800 // 0.1 s at 8 kHz, 8-bit mono
  const buf = new Uint8Array(44 + n)
  const dv = new DataView(buf.buffer)
  const w = (o: number, t: string) => [...t].forEach((c, i) => (buf[o + i] = c.charCodeAt(0)))
  w(0, 'RIFF'); dv.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt ')
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true)
  dv.setUint32(24, 8000, true); dv.setUint32(28, 8000, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true)
  w(36, 'data'); dv.setUint32(40, n, true); buf.fill(128, 44)
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
}

/** iOS Safari needs one play() inside a user gesture before audio works. */
export function unlockAudio() {
  if (unlocked) return
  unlocked = true
  const p = getPlayer()
  p.src = silentWav()
  p.play().catch(() => {})
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.getVoices()
    } catch {
      /* ignore */
    }
  }
}

export function speakTts(text: string, slow = false) {
  if (!('speechSynthesis' in window)) return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'zh-CN'
  u.rate = slow ? 0.6 : 0.9
  const v = window.speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().replace('_', '-').startsWith('zh-cn'))
  if (v) u.voice = v
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(u)
}

export function playAudio(path: string | undefined, fallbackText: string, slow = false): Promise<void> {
  if (!path) {
    speakTts(fallbackText, slow)
    return Promise.resolve()
  }
  const p = getPlayer()
  p.pause()
  p.src = BASE + path
  p.playbackRate = 1
  return p.play().catch(() => speakTts(fallbackText, slow))
}

export function stopAudio() {
  player?.pause()
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}

/** Fetch files so the service worker caches them for offline use. */
export async function prefetchAudio(paths: string[], onProgress?: (done: number, total: number) => void) {
  let done = 0
  const queue = [...paths]
  const worker = async () => {
    while (queue.length) {
      const p = queue.shift()!
      try {
        await fetch(BASE + p)
      } catch {
        /* offline: skip */
      }
      onProgress?.(++done, paths.length)
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
}
