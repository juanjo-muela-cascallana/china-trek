/** Lenient matching for speech answers. */

const STRIP = /[\s,.!?;:"'“”‘’…/()·、。,!?;:]/g

export function normalizeHanzi(s: string): string {
  return s.replace(STRIP, '').replace(/[A-Z]/g, (c) => c.toLowerCase())
}

/** Length of the longest common subsequence. */
export function lcs(a: string, b: string): number {
  const A = [...a]
  const B = [...b]
  const dp = Array(B.length + 1).fill(0)
  for (let i = 1; i <= A.length; i++) {
    let prev = 0
    for (let j = 1; j <= B.length; j++) {
      const tmp = dp[j]
      dp[j] = A[i - 1] === B[j - 1] ? prev + 1 : Math.max(dp[j], dp[j - 1])
      prev = tmp
    }
  }
  return dp[B.length]
}

/** Similarity 0..1 of a recognised transcript to the target (by characters). */
export function similarity(heard: string, target: string): number {
  const h = normalizeHanzi(heard)
  const t = normalizeHanzi(target)
  if (!t.length) return 0
  if (h.includes(t)) return 1
  return lcs(h, t) / [...t].length
}

/** Best similarity over all recognition alternatives; pass at >= threshold. */
export function speechMatches(alternatives: string[], target: string, threshold = 0.6): { ok: boolean; score: number; best: string } {
  let best = ''
  let score = 0
  for (const a of alternatives) {
    const s = similarity(a, target)
    if (s > score) {
      score = s
      best = a
    }
  }
  return { ok: score >= threshold, score, best }
}

export function tilesCorrect(order: number[], n: number): boolean {
  return order.length === n && order.every((v, i) => v === i)
}
