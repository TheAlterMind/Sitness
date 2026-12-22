import { useId } from 'react'

/**
 * The home countdown: an arc filling toward the next break, in six designs that match the breaks
 * meter (Settings → Appearance → Timer ring). Drawn in a 0–100 box; the timer text sits on top in
 * HTML. Versions 3–6 carry a scale whose numbers follow the reminder interval (60 min → 0/15/30/45).
 * No panels or frames: like the meter, every design sits straight on the page.
 */
const C = 50
const rad = (d: number) => (d * Math.PI) / 180
/** A point at `deg` clockwise from 12 o'clock. */
function pol(deg: number, r: number) {
  return { x: C + r * Math.sin(rad(deg)), y: C - r * Math.cos(rad(deg)) }
}
function tick(deg: number, r1: number, r2: number) {
  const a = pol(deg, r1), b = pol(deg, r2)
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
}
function arcPath(from: number, to: number, r: number) {
  const a = pol(from, r), b = pol(to, r)
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`
}

export function Ring({ progress, variant = 1, minutes = 60 }: { progress: number; variant?: number; minutes?: number }) {
  const v = variant >= 1 && variant <= 6 ? variant : 1
  const hatchId = `ring-hatch-${useId().replace(/:/g, '')}`
  const p = Math.min(1, Math.max(0, progress))
  const label = (f: number) => String(Math.round(f * minutes))

  /** The track and the filled arc; `kind` adds the concept's texture to the band. */
  const band = (r: number, w: number, kind: 'solid' | 'ticked' | 'hatched') => {
    const circ = 2 * Math.PI * r
    return (
      <>
        <circle cx={C} cy={C} r={r} fill="none" stroke="var(--ring-track)" strokeWidth={w} />
        {p > 0 && (
          <circle cx={C} cy={C} r={r} fill="none" strokeWidth={w} strokeLinecap={kind === 'solid' ? 'round' : 'butt'}
            stroke={kind === 'hatched' ? `url(#${hatchId})` : 'var(--accent)'}
            strokeDasharray={`${circ * p} ${circ}`} transform={`rotate(-90 ${C} ${C})`} />
        )}
        {kind === 'hatched' && p > 0 && (
          <>
            <path d={arcPath(0, Math.max(0.01, 360 * p - 0.01), r - w / 2)} fill="none" className="ring-lit" strokeWidth={0.5} />
            <path d={arcPath(0, Math.max(0.01, 360 * p - 0.01), r + w / 2)} fill="none" className="ring-lit" strokeWidth={0.5} />
          </>
        )}
        {kind === 'ticked' && (
          // fine dark ticks across the band, as on the concept's ribbed ring
          <circle cx={C} cy={C} r={r} fill="none" className="ring-ribs" strokeWidth={w}
            strokeDasharray={`0.35 ${(circ / 120 - 0.35).toFixed(3)}`} transform={`rotate(-90 ${C} ${C})`} />
        )}
      </>
    )
  }
  /** `n` ticks between r1 and r2, every `every`-th one from r1Long instead and thicker. */
  const ticks = (n: number, r1: number, r2: number, every = 0, r1Long = r1, w = 0.4, wl = 0.7, skip: number[] = []) => {
    const out: JSX.Element[] = []
    for (let i = 0; i < n; i++) {
      if (skip.includes(i)) continue
      const long = every > 0 && i % every === 0
      out.push(<line key={i} {...tick((360 * i) / n, long ? r1Long : r1, r2)} className="ring-scale" strokeWidth={long ? wl : w} />)
    }
    return out
  }
  const labels = (fracs: number[], r: number, size: number, lit = false) => fracs.map(f => {
    const pt = pol(360 * f, r)
    return (
      <text key={f} x={pt.x} y={pt.y} fontSize={size} textAnchor="middle" dominantBaseline="central"
        className={lit && f <= p ? 'ring-label lit' : 'ring-label'}>{label(f)}</text>
    )
  })

  let body: JSX.Element
  if (v === 2) {
    // Framed: an outer bezel line with cardinal markers, twelve hour ticks inside.
    body = (
      <>
        {band(41, 6, 'solid')}
        <circle cx={C} cy={C} r={46.5} fill="none" className="ring-scale" strokeWidth={0.5} />
        {[0, 90, 180, 270].map(d => <line key={d} {...tick(d, 44.5, 49.5)} className="ring-scale" strokeWidth={0.8} />)}
        {ticks(12, 32.5, 35, 3, 31, 0.5, 0.8)}
      </>
    )
  } else if (v === 3) {
    // Classic: a ribbed band, a minute scale with quarter numbers outside, an inner ring of ticks.
    body = (
      <>
        {band(38, 6, 'ticked')}
        {ticks(60, 43, 45.5, 5, 42.2, 0.35, 0.7, [0, 15, 30, 45])}
        {labels([0, 0.25, 0.5, 0.75], 45, 3.6)}
        <circle cx={C} cy={C} r={32.5} fill="none" className="ring-scale" strokeWidth={0.4} />
        {ticks(12, 30.5, 32.5, 3, 29.5, 0.45, 0.7)}
      </>
    )
  } else if (v === 4) {
    // Studio: a "TIMER" bracket on top, a scale numbered in tens, side crosshairs, ribbed band.
    const tens = [1, 2, 3, 4, 5].map(k => k / 6)
    const tl = pol(-27, 48.5), tr = pol(27, 48.5)
    body = (
      <>
        {band(38, 6, 'ticked')}
        <circle cx={C} cy={C} r={43} fill="none" className="ring-scale" strokeWidth={0.4} />
        {ticks(60, 43, 45, 5, 43, 0.35, 0.7, [0, 10, 20, 30, 40, 50])}
        {labels(tens, 46.5, 3.4)}
        <path d={arcPath(-27, -9, 48.5)} fill="none" className="ring-scale" strokeWidth={0.45} />
        <path d={arcPath(9, 27, 48.5)} fill="none" className="ring-scale" strokeWidth={0.45} />
        <line x1={tl.x} y1={tl.y} x2={tl.x + 0.6} y2={tl.y + 2.4} className="ring-scale" strokeWidth={0.45} />
        <line x1={tr.x} y1={tr.y} x2={tr.x - 0.6} y2={tr.y + 2.4} className="ring-scale" strokeWidth={0.45} />
        <text x={C} y={C - 48.5} fontSize={3.2} textAnchor="middle" dominantBaseline="central" className="ring-label" letterSpacing={0.3}>TIMER</text>
        {[90, 270].map(d => <line key={d} {...tick(d, 43, 50)} className="ring-scale" strokeWidth={0.5} />)}
        {ticks(60, 32, 33.5, 5, 30.5, 0.3, 0.6)}
      </>
    )
  } else if (v === 5) {
    // Precision: a hatched band between two scale lines, numbers outside, a dashed inner ring
    // with crosshair pins top and bottom.
    const fr = [0, 2, 3, 4, 6, 8, 9, 10].map(k => k / 12)
    body = (
      <>
        {band(38, 6, 'hatched')}
        <circle cx={C} cy={C} r={42.6} fill="none" className="ring-scale" strokeWidth={0.4} />
        <circle cx={C} cy={C} r={45.4} fill="none" className="ring-scale" strokeWidth={0.4} />
        {ticks(120, 42.6, 44.2, 10, 42.6, 0.25, 0.6)}
        {labels(fr, 48.3, 3.2)}
        <circle cx={C} cy={C} r={32} fill="none" className="ring-scale" strokeWidth={0.4} strokeDasharray="1.2 1" />
        {[0, 180].map(d => { const pt = pol(d, 27.5); return <circle key={d} cx={pt.x} cy={pt.y} r={1.1} fill="none" className="ring-scale" strokeWidth={0.4} /> })}
        {[0, 180].map(d => <line key={`l${d}`} {...tick(d, 28.6, 32)} className="ring-scale" strokeWidth={0.4} />)}
      </>
    )
  } else if (v === 6) {
    // Instrument: a hatched band with a lit inner rail, dense outer scale in tens, an inner ring of
    // numbers every twelfth, and crosshair marks at the four points.
    const tens = [0, 1, 2, 3, 4, 5].map(k => k / 6)
    const twelfths = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(k => k / 12).filter(f => f !== 0.25 && f !== 0.75)
    const railC = 2 * Math.PI * 34.2
    body = (
      <>
        {band(39, 6, 'hatched')}
        <circle cx={C} cy={C} r={34.2} fill="none" className="ring-scale" strokeWidth={0.4} />
        {p > 0 && <circle cx={C} cy={C} r={34.2} fill="none" className="ring-lit" strokeWidth={0.7}
          strokeDasharray={`${railC * p} ${railC}`} transform={`rotate(-90 ${C} ${C})`} />}
        <circle cx={C} cy={C} r={43.2} fill="none" className="ring-scale" strokeWidth={0.4} />
        {ticks(120, 43.2, 44.8, 10, 43.2, 0.22, 0.55)}
        {labels(tens, 47.6, 3)}
        {labels(twelfths, 30.2, 2.6)}
        {[90, 270].map(d => <line key={d} {...tick(d, 44.8, 50)} className="ring-scale" strokeWidth={0.5} />)}
        {[45, 135, 225, 315].map(d => <line key={d} {...tick(d, 45.5, 48)} className="ring-scale" strokeWidth={0.35} />)}
      </>
    )
  } else {
    // Minimal: the original single arc.
    body = band(45, 7, 'solid')
  }

  return (
    <svg viewBox="0 0 100 100" className="ring" role="img" aria-label="Time until the next break" overflow="visible">
      <defs>
        <pattern id={hatchId} width={1.6} height={1.6} patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <rect width={1.6} height={1.6} className="ring-hatch-bg" />
          <line x1={0} y1={0} x2={0} y2={1.6} className="ring-lit" strokeWidth={0.8} />
        </pattern>
      </defs>
      {body}
    </svg>
  )
}
