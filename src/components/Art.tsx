/** Illustrations made in code: panda mascot, lantern, city skylines. */
import type { City } from '../lib/content'

export type PandaMood = 'happy' | 'cheer' | 'sad' | 'think'

export function Panda({ size = 96, mood = 'happy', className = '' }: { size?: number; mood?: PandaMood; className?: string }) {
  const eye = mood === 'cheer' ? 'M-3 1 Q0 -3 3 1' : mood === 'sad' ? 'M-3 -1 Q0 2 3 -1' : null
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} role="img" aria-label="Panda mascot">
      {/* ears */}
      <circle cx="30" cy="28" r="15" fill="#1d2433" />
      <circle cx="90" cy="28" r="15" fill="#1d2433" />
      {/* body */}
      <ellipse cx="60" cy="100" rx="34" ry="22" fill="#fff" stroke="#1d2433" strokeWidth="2" />
      <ellipse cx="32" cy="98" rx="10" ry="14" fill="#1d2433" transform={mood === 'cheer' ? 'rotate(40 32 98) translate(0 -14)' : ''} />
      <ellipse cx="88" cy="98" rx="10" ry="14" fill="#1d2433" transform={mood === 'cheer' ? 'rotate(-40 88 98) translate(0 -14)' : ''} />
      {/* head */}
      <ellipse cx="60" cy="56" rx="38" ry="34" fill="#fff" stroke="#1d2433" strokeWidth="2" />
      {/* eye patches */}
      <ellipse cx="44" cy="54" rx="10" ry="13" fill="#1d2433" transform="rotate(-25 44 54)" />
      <ellipse cx="76" cy="54" rx="10" ry="13" fill="#1d2433" transform="rotate(25 76 54)" />
      {eye ? (
        <g stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d={eye} transform="translate(45 54)" />
          <path d={eye} transform="translate(75 54)" />
        </g>
      ) : (
        <g fill="#fff">
          <circle cx="46" cy="53" r="4" />
          <circle cx="74" cy="53" r="4" />
          <circle cx="47" cy="52" r="1.6" fill="#1d2433" />
          <circle cx="75" cy="52" r="1.6" fill="#1d2433" />
        </g>
      )}
      {/* nose + mouth */}
      <ellipse cx="60" cy="66" rx="5" ry="3.5" fill="#1d2433" />
      {mood === 'sad' ? (
        <path d="M53 77 Q60 72 67 77" stroke="#1d2433" strokeWidth="2" fill="none" strokeLinecap="round" />
      ) : mood === 'think' ? (
        <path d="M54 75 L66 75" stroke="#1d2433" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M52 72 Q60 81 68 72" stroke="#1d2433" strokeWidth="2" fill={mood === 'cheer' ? '#c8102e' : 'none'} strokeLinecap="round" />
      )}
      {/* cheeks */}
      <circle cx="36" cy="70" r="4" fill="#f7a8b8" opacity="0.7" />
      <circle cx="84" cy="70" r="4" fill="#f7a8b8" opacity="0.7" />
      {/* gold scarf */}
      <path d="M26 82 Q60 96 94 82 L94 90 Q60 104 26 90 Z" fill="#fdb515" stroke="#d99a00" strokeWidth="1.5" />
      <path d="M78 90 L88 112 L78 110 L72 94 Z" fill="#fdb515" stroke="#d99a00" strokeWidth="1.5" />
    </svg>
  )
}

export function Lantern({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size * 1.6} viewBox="0 0 40 64" className={className} aria-hidden="true">
      <line x1="20" y1="0" x2="20" y2="8" stroke="#8a6d1f" strokeWidth="1.5" />
      <rect x="13" y="8" width="14" height="4" rx="1" fill="#d99a00" />
      <ellipse cx="20" cy="28" rx="16" ry="16" fill="#c8102e" />
      <path d="M20 12 Q8 28 20 44 M20 12 Q32 28 20 44 M20 12 L20 44" stroke="#8e0b20" strokeWidth="1" fill="none" />
      <rect x="13" y="43" width="14" height="4" rx="1" fill="#d99a00" />
      <g stroke="#fdb515" strokeWidth="1.2">
        <line x1="16" y1="47" x2="16" y2="60" />
        <line x1="20" y1="47" x2="20" y2="63" />
        <line x1="24" y1="47" x2="24" y2="60" />
      </g>
    </svg>
  )
}

/** Simple silhouettes of each city's landmark. */
export function Skyline({ city, className = '' }: { city: City; className?: string }) {
  const ink = 'currentColor'
  const common = { className, viewBox: '0 0 300 80', preserveAspectRatio: 'xMidYMax meet', 'aria-hidden': true } as const
  switch (city) {
    case 'Beijing':
      return (
        <svg {...common}>
          {/* Tiananmen-style gate + Great Wall */}
          <path d="M0 70 L40 62 L60 66 L80 58 L100 64 L110 64" stroke={ink} strokeWidth="3" fill="none" opacity="0.5" />
          <g fill={ink}>
            <rect x="120" y="50" width="90" height="25" />
            <path d="M110 50 L220 50 L205 38 L125 38 Z" />
            <rect x="135" y="30" width="60" height="9" />
            <path d="M125 30 L205 30 L192 20 L138 20 Z" />
            <rect x="160" y="60" width="10" height="15" fill="#fbf6ec" />
          </g>
          <path d="M220 70 L250 60 L270 66 L300 56" stroke={ink} strokeWidth="3" fill="none" opacity="0.5" />
        </svg>
      )
    case 'Shanghai':
      return (
        <svg {...common}>
          <g fill={ink}>
            <rect x="40" y="40" width="20" height="40" />
            <rect x="70" y="20" width="16" height="60" />
            <path d="M200 80 L206 10 L212 80 Z" />
            {/* Oriental Pearl */}
            <rect x="148" y="5" width="3" height="75" />
            <circle cx="149.5" cy="55" r="11" />
            <circle cx="149.5" cy="28" r="7" />
            <rect x="225" y="30" width="22" height="50" rx="2" />
            <path d="M100 80 L110 25 L122 25 L130 80 Z" />
          </g>
          <path d="M0 78 Q75 70 150 78 T300 78" stroke={ink} strokeWidth="2" fill="none" opacity="0.4" />
        </svg>
      )
    case 'Chongqing':
      return (
        <svg {...common}>
          {/* stacked stilt houses (Hongyadong) + bridge */}
          <g fill={ink}>
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <rect x={70 + i * 6} y={70 - i * 14} width={80 - i * 12} height="11" />
                <path d={`M${64 + i * 6} ${70 - i * 14} L${156 - i * 6} ${70 - i * 14} L${148 - i * 6} ${64 - i * 14} L${72 + i * 6} ${64 - i * 14} Z`} />
              </g>
            ))}
          </g>
          <path d="M170 60 Q235 20 300 60" stroke={ink} strokeWidth="3" fill="none" />
          <path d="M170 60 L300 60" stroke={ink} strokeWidth="3" />
          {[190, 210, 235, 260, 280].map((x) => (
            <line key={x} x1={x} y1="60" x2={x} y2={x < 235 ? 60 - (x - 170) * 0.55 : 60 - (300 - x) * 0.55} stroke={ink} strokeWidth="1" />
          ))}
        </svg>
      )
    case 'Chengdu':
      return (
        <svg {...common}>
          {/* bamboo + small panda */}
          <g stroke={ink} strokeWidth="4">
            <line x1="40" y1="80" x2="44" y2="5" />
            <line x1="60" y1="80" x2="58" y2="15" />
            <line x1="250" y1="80" x2="254" y2="10" />
          </g>
          <g fill={ink}>
            <path d="M44 25 q14 -8 24 -2 q-12 4 -24 2z" />
            <path d="M58 40 q-14 -8 -24 -2 q12 4 24 2z" />
            <path d="M254 30 q14 -8 24 -2 q-12 4 -24 2z" />
            <ellipse cx="150" cy="66" rx="30" ry="14" />
            <circle cx="150" cy="44" r="16" fill="#fbf6ec" stroke={ink} strokeWidth="3" />
            <circle cx="138" cy="31" r="6" />
            <circle cx="162" cy="31" r="6" />
            <ellipse cx="144" cy="44" rx="4" ry="5" />
            <ellipse cx="156" cy="44" rx="4" ry="5" />
          </g>
        </svg>
      )
    case 'Zhangjiajie':
      return (
        <svg {...common}>
          {/* sandstone pillars with mist */}
          <g fill={ink}>
            <path d="M30 80 L34 30 Q40 22 46 30 L50 80 Z" />
            <path d="M70 80 L73 12 Q80 4 87 12 L90 80 Z" />
            <path d="M120 80 L124 38 Q130 32 136 38 L140 80 Z" />
            <path d="M175 80 L178 20 Q186 12 194 20 L197 80 Z" />
            <path d="M230 80 L233 34 Q240 26 247 34 L250 80 Z" />
          </g>
          <g fill="#fbf6ec" opacity="0.8">
            <ellipse cx="90" cy="58" rx="60" ry="5" />
            <ellipse cx="210" cy="48" rx="70" ry="5" />
          </g>
        </svg>
      )
  }
}
