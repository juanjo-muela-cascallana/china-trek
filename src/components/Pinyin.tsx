import { toneSegments } from '../lib/pinyin'

const TONE_CLASS = ['', 'text-t1', 'text-t2', 'text-t3', 'text-t4', 'text-t5']

/** Pinyin with each syllable in its tone colour (1 red, 2 orange, 3 green, 4 blue). */
export function Pinyin({ pinyin, numeric, className = '' }: { pinyin: string; numeric: string; className?: string }) {
  const segs = toneSegments(pinyin, numeric)
  return (
    <span className={className}>
      {segs.map((s, i) =>
        s.tone ? (
          <span key={i} className={`${TONE_CLASS[s.tone]} font-semibold`}>
            {s.text}
          </span>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </span>
  )
}

export function ToneChip({ tone, label }: { tone: number; label?: string }) {
  const bg = ['', 'bg-t1', 'bg-t2', 'bg-t3', 'bg-t4', 'bg-t5'][tone]
  return <span className={`inline-flex items-center justify-center rounded-full ${bg} text-white text-xs font-bold px-2 py-0.5`}>{label ?? tone}</span>
}
