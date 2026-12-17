import { useEffect, useState, type CSSProperties } from 'react'
import { Button } from 'antd-mobile'
import { Medallion } from './Medallion'
import type { BadgeUnlock } from '../types'

/** Small flat shapes around the medallion: [x%, y%, kind, colour, rotation]. */
const CONFETTI: [number, number, 'dot' | 'ring' | 'dash' | 'star', string, number][] = [
  [18, 14, 'dash', 'var(--accent)', 35], [38, 6, 'dot', 'var(--accent)', 0], [72, 4, 'dash', '#2FB6A0', -30],
  [86, 16, 'star', '#D89C46', 0], [8, 30, 'ring', 'var(--accent)', 0], [94, 34, 'dash', 'var(--accent)', -35],
  [4, 52, 'dash', '#D89C46', 20], [96, 50, 'dot', '#2FB6A0', 0], [6, 72, 'dot', '#2FB6A0', 0],
  [94, 76, 'dash', 'var(--accent)', 25], [14, 88, 'star', 'var(--accent)', 0], [84, 92, 'star', '#D89C46', 0],
  [26, 98, 'dash', '#D89C46', -40], [74, 100, 'dash', '#2FB6A0', 40],
]

function Bit({ kind, color }: { kind: string; color: string }) {
  if (kind === 'dot') return <svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill={color} /></svg>
  if (kind === 'ring') return <svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="3.5" fill="none" stroke={color} strokeWidth="1.6" /></svg>
  if (kind === 'star') return <svg viewBox="0 0 10 10"><path d="M5 0l1.3 3.7L10 5 6.3 6.3 5 10 3.7 6.3 0 5l3.7-1.3z" fill={color} /></svg>
  return <svg viewBox="0 0 10 10"><rect x="0" y="4" width="10" height="2.4" rx="1.2" fill={color} /></svg>
}

/** Counts from 0 up to `to` after a short delay; shows the final value at once under reduced motion. */
function useCountUp(to: number, on: boolean) {
  const still = !on || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [n, setN] = useState(still ? to : 0)
  useEffect(() => {
    if (still) { setN(to); return }
    let raf = 0
    const start = performance.now() + 350, dur = 700
    const tick = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - start) / dur))
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, still])
  return n
}

/** The full-screen celebration for one badge tier. */
export function BadgeSplash({ unlock, onNext, countUp = true }: { unlock: BadgeUnlock; onNext: () => void; countUp?: boolean }) {
  const xp = useCountUp(unlock.xp, countUp)
  return (
    <div className="page splash" role="dialog" aria-label={`Badge: ${unlock.title}`}>
      <div className="splash-body" key={`${unlock.id}${unlock.tier}`}>
        <div className="splash-art">
          <div className="splash-disc" />
          {CONFETTI.map(([x, y, kind, color, rot], i) => (
            <span key={i} className="confetti" style={{
              left: `${x}%`, top: `${y}%`, transform: `translate(-50%, -50%) rotate(${rot}deg)`,
              // Offset back to the centre, used by the burst animation (the art is ~300px wide).
              '--dx': `${(50 - x) * 3}px`, '--dy': `${(50 - y) * 3}px`,
            } as CSSProperties}>
              <Bit kind={kind} color={color} />
            </span>
          ))}
          <div className="splash-medal"><Medallion id={unlock.id} tier={unlock.tier} tiered={unlock.tiered} size={220} /></div>
        </div>
        <h1 className="splash-title">{unlock.title}</h1>
        <div className="splash-sub">{unlock.achieved}</div>
        <div className="splash-xp" aria-label={`plus ${unlock.xp} XP`}>+{xp} XP</div>
        {unlock.next && <div className="splash-next">Next: {unlock.next}</div>}
      </div>
      <footer className="actions single">
        <Button color="primary" size="large" block onClick={onNext}>Nice</Button>
      </footer>
    </div>
  )
}
