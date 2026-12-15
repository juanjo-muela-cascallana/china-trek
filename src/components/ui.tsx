import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'gold' | 'ghost' | 'danger' | 'success'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-berkeley text-white shadow-[0_4px_0_#00244a] active:shadow-none active:translate-y-1',
  gold: 'bg-gold text-berkeley shadow-[0_4px_0_#d99a00] active:shadow-none active:translate-y-1',
  ghost: 'bg-white text-berkeley border-2 border-berkeley-100 shadow-[0_3px_0_#dfe8f3] active:shadow-none active:translate-y-[3px]',
  danger: 'bg-cnred text-white shadow-[0_4px_0_#8e0b20] active:shadow-none active:translate-y-1',
  success: 'bg-jade text-white shadow-[0_4px_0_#1f6b41] active:shadow-none active:translate-y-1',
}

export function Button({
  variant = 'primary',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; children: ReactNode }) {
  return (
    <button
      {...rest}
      className={`min-h-12 rounded-2xl px-5 py-3 font-bold tracking-wide transition disabled:opacity-40 disabled:shadow-none disabled:translate-y-0 ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

export function Ring({ value, size = 64, stroke = 7, children, color = '#fdb515' }: { value: number; size?: number; stroke?: number; children?: ReactNode; color?: string }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value))
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.25)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - v)} strokeLinecap="round" style={{ transition: 'stroke-dashoffset .6s' }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  )
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-10 text-berkeley" role="status">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-berkeley-100 border-t-gold" />
      <span className="text-sm">{label}</span>
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl bg-white p-4 shadow-sm ring-1 ring-black/5 ${className}`}>{children}</div>
}

export function SpeakerButton({ onClick, label = 'Play audio', slow = false, size = 'md' }: { onClick: () => void; label?: string; slow?: boolean; size?: 'md' | 'lg' }) {
  const dim = size === 'lg' ? 'h-16 w-16 text-3xl' : 'h-12 w-12 text-xl'
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`${dim} inline-flex items-center justify-center rounded-2xl ${slow ? 'bg-gold-100 text-berkeley' : 'bg-berkeley text-white'} shadow-[0_3px_0_rgba(0,0,0,.2)] active:translate-y-[3px] active:shadow-none`}
    >
      {slow ? '🐢' : '🔊'}
    </button>
  )
}
