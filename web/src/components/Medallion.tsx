import type { ReactNode } from 'react'
import ten from '../assets/badges/ten.png'
import combo5 from '../assets/badges/combo5.png'
import streak3 from '../assets/badges/streak3.png'
import water from '../assets/badges/water.png'
import hour from '../assets/badges/hour.png'
import floorbadge from '../assets/badges/floorbadge.png'
import first from '../assets/badges/first.png'
import perfect from '../assets/badges/perfect.png'
import rounded from '../assets/badges/rounded.png'

/** Each badge's emblem: a 256px light disc, drawn inside the tier frame. */
const ART: Record<string, string> = { first, ten, combo5, streak3, water, perfect, hour, rounded, floorbadge }

const C = 60          // centre
const DISC = 34       // emblem disc radius
const RING = 39       // accent ring, stroke 7
const OUTLINE = '#1E1636'

function points(n: number, r1: number, r2: number, w: number) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    const tip = [C + Math.cos(a) * r2, C + Math.sin(a) * r2]
    const l = [C + Math.cos(a - w) * r1, C + Math.sin(a - w) * r1]
    const r = [C + Math.cos(a + w) * r1, C + Math.sin(a + w) * r1]
    return <path key={i} d={`M${l[0]},${l[1]} L${tip[0]},${tip[1]} L${r[0]},${r[1]} Z`} />
  })
}

/** Leaves along both sides, from the bottom up to [reach] (0..1 of the half circle). */
function laurels(reach: number) {
  const out: ReactNode[] = []
  const count = Math.round(4 + reach * 6)
  for (const side of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count
      const a = Math.PI / 2 + side * (0.35 + t * reach * (Math.PI - 0.7))   // from the bottom, round each side
      const x = C + Math.cos(a) * 50, y = C + Math.sin(a) * 50
      const deg = (a * 180) / Math.PI + (side > 0 ? -60 : 60) + 90
      out.push(<ellipse key={`${side}${i}`} cx={x} cy={y} rx={2.8} ry={6} transform={`rotate(${deg} ${x} ${y})`} />)
    }
  }
  return out
}

/**
 * A badge medallion. The frame gains detail with each tier: I a plain ring, II notches,
 * III a second ring, IV short laurels, V long laurels, VI a full wreath and a star.
 * Tier 0 draws a dimmed tier-I frame for a badge not earned yet.
 */
export function Medallion({ id, tier, tiered, size = 48 }: { id: string; tier: number; tiered: boolean; size?: number }) {
  const t = Math.max(1, Math.min(6, tier))
  const art = ART[id]
  const ribbon = tiered && tier > 0
  return (
    <svg className={tier > 0 ? 'medallion' : 'medallion locked'} width={`${size / 16}rem`} height={`${size / 16}rem`}
      viewBox="0 -4 120 132" aria-hidden="true">
      <g fill="var(--accent)" stroke={OUTLINE} strokeWidth={1.4} strokeLinejoin="round">
        {t >= 4 && laurels(t === 4 ? 0.35 : t === 5 ? 0.65 : 0.95)}
        {t >= 2 && points(t >= 6 ? 8 : 4, RING + 3, RING + (t >= 3 ? 11 : 9), 0.16)}
        {t >= 6 && <path d="M60 -2l3 6.3 6.9.6-5.2 4.6 1.6 6.8L60 12.6l-6.3 3.7 1.6-6.8-5.2-4.6 6.9-.6z" />}
      </g>
      {t >= 3 && <circle cx={C} cy={C} r={RING + 5.5} fill="none" stroke="var(--accent)" strokeWidth={2} />}
      <circle cx={C} cy={C} r={RING} fill="none" stroke={OUTLINE} strokeWidth={10} />
      <circle cx={C} cy={C} r={RING} fill="none" stroke="var(--accent)" strokeWidth={7} />
      <circle cx={C} cy={C} r={DISC} fill="#E3DAF6" />
      {art && <image href={art} x={C - DISC} y={C - DISC} width={DISC * 2} height={DISC * 2} />}
      {ribbon && (
        <g>
          <path d="M38 102h44l-4 6 4 6H38l4-6z" fill="var(--accent)" stroke={OUTLINE} strokeWidth={1.4} strokeLinejoin="round" />
          <text x={C} y={111.5} textAnchor="middle" fontSize={10} fontWeight={700} fill="#fff" fontFamily="Georgia, serif">{romanOf(tier)}</text>
        </g>
      )}
    </svg>
  )
}

export function romanOf(n: number): string {
  return ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] ?? String(n)
}
