/**
 * Breaks done today as a needle meter, drawn to the proportions of the approved concept image
 * (panel 1430 × 980). The scale is a wide, flat arc whose centre sits well below the needle pivot,
 * as on a real level meter: an outer line with long ticks pointing out, an inner line with short
 * ticks pointing in, a segmented lit band under it, and the numbers turned along the curve.
 * The scale runs from 0 to the day's goal, with a numbered long tick at every whole break.
 */
// No panel: the view is cropped to the scale, the needle and the hub.
const VIEW = '120 150 1190 750'
const AX = 715, AY = 992          // centre of the scale arcs (below the pivot)
const PX = 715, PY = 805          // needle pivot
const R_OUT = 712                 // outer scale line; long ticks rise from it
const R_IN = 677                  // inner scale line; short ticks hang from it
const BAND_OUT = 675, BAND_IN = 633
const R_LABEL = 578
const SWEEP = 44.6                // degrees either side of upright

const rad = (d: number) => (d * Math.PI) / 180
function at(angleDeg: number, r: number) {
  return { x: AX + r * Math.sin(rad(angleDeg)), y: AY - r * Math.cos(rad(angleDeg)) }
}
function arc(from: number, to: number, r: number) {
  const a = at(from, r), b = at(to, r)
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} A ${r} ${r} 0 0 1 ${b.x.toFixed(1)} ${b.y.toFixed(1)}`
}
function band(from: number, to: number) {
  const a = at(from, BAND_OUT), b = at(to, BAND_OUT), c = at(to, BAND_IN), d = at(from, BAND_IN)
  return `M ${a.x} ${a.y} A ${BAND_OUT} ${BAND_OUT} 0 0 1 ${b.x} ${b.y} L ${c.x} ${c.y} A ${BAND_IN} ${BAND_IN} 0 0 0 ${d.x} ${d.y} Z`
}
function seg(ang: number, r1: number, r2: number) {
  const a = at(ang, r1), b = at(ang, r2)
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
}

// Where a number's ink centre sits relative to its start/baseline origin, measured in the page's font.
let measureCtx: CanvasRenderingContext2D | null = null
const inkCache = new Map<string, { x: number; y: number }>()
function inkCentre(text: string, size: number) {
  const key = `${text}@${size}`
  const hit = inkCache.get(key)
  if (hit) return hit
  measureCtx ??= document.createElement('canvas').getContext('2d')
  let res = { x: (size * 0.55 * text.length) / 2, y: -size * 0.36 }  // fallback: typical digit proportions
  if (measureCtx) {
    measureCtx.font = `${size}px ${getComputedStyle(document.body).fontFamily}`
    const m = measureCtx.measureText(text)
    res = {
      x: (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2,
      y: (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2,
    }
  }
  inkCache.set(key, res)
  return res
}

export function BreakMeter({ value, goal }: { value: number; goal: number }) {
  const max = Math.max(1, goal)
  const shown = Math.min(Math.max(0, value), max)
  const angleOf = (v: number) => -SWEEP + (2 * SWEEP * v) / max
  const lit = (v: number) => shown > 0 && v <= shown + 1e-6
  const cls = (v: number) => (lit(v) ? 'meter-lit' : 'meter-dim')

  // Long ticks on each whole break, four short ones between (fewer on long scales so they stay apart).
  const minor = max <= 10 ? 5 : max <= 16 ? 2 : 1
  const out: JSX.Element[] = []
  // A long tick at every whole number, 0 to the goal, each numbered underneath.
  for (let i = 0; i <= max * minor; i++) {
    const v = i / minor
    const major = i % minor === 0
    const end = i === 0 || i === max * minor
    out.push(<line key={i} {...seg(angleOf(v), R_OUT - 4, R_OUT + (end ? 108 : major ? 96 : 42))}
      className={cls(v)} strokeWidth={major ? 13 : 7} strokeLinecap="butt" />)
  }

  // Short inward ticks on every half break; on the lit band they read as dark dividers.
  const inner: JSX.Element[] = []
  for (let i = 1; i < max * 2; i++) {
    const v = i / 2
    inner.push(<line key={i} {...seg(angleOf(v), R_IN, R_IN - 34)}
      className={lit(v) && v < shown ? 'meter-divider' : 'meter-dim'} strokeWidth={7} />)
  }

  // Every number, turned to follow the arc. Each is centred on its own ink (not the font box),
  // so a "0" and a "7" sit at exactly mirrored spots and the scale reads level.
  const labels: JSX.Element[] = []
  const fontSize = max <= 10 ? 66 : max <= 14 ? 56 : 46
  for (let n = 0; n <= max; n++) {
    const ang = angleOf(n)
    const p = at(ang, R_LABEL)
    const ink = inkCentre(String(n), fontSize)
    labels.push(
      <text key={n} x={p.x - ink.x} y={p.y - ink.y} transform={`rotate(${ang.toFixed(2)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
        className={lit(n) ? 'meter-label lit' : 'meter-label'} fontSize={fontSize}>{n}</text>,
    )
  }

  // The needle pivots at the hub and reaches just past the outer line at the count.
  const tip = at(angleOf(shown), R_OUT + 14)
  const needleAngle = (Math.atan2(tip.x - PX, PY - tip.y) * 180) / Math.PI
  const needleLen = Math.hypot(tip.x - PX, tip.y - PY)

  const endIn = at(SWEEP, R_IN)
  const endInTick = seg(SWEEP, R_IN, R_IN - 40)

  return (
    <svg className="break-meter" viewBox={VIEW} role="img" aria-label={`Breaks today: ${value} of ${goal}`}>

      {/* outer line: lit up to the count, grey after */}
      <path d={arc(-SWEEP, SWEEP, R_OUT)} className="meter-dim" strokeWidth={7} fill="none" />
      {shown > 0 && <path d={arc(-SWEEP, angleOf(shown), R_OUT)} className="meter-lit" strokeWidth={7} fill="none" />}
      {out}

      {/* inner line with its hooked right end */}
      <path d={arc(-SWEEP, SWEEP, R_IN)} className="meter-dim" strokeWidth={6} fill="none" />
      <line x1={endIn.x} y1={endIn.y} x2={endInTick.x2} y2={endInTick.y2} className="meter-dim" strokeWidth={7} />
      {shown > 0 && <path d={band(-SWEEP, angleOf(shown))} className="meter-band" />}
      {shown > 0 && <path d={arc(-SWEEP, angleOf(shown), R_IN)} className="meter-lit" strokeWidth={6} fill="none" />}
      {shown > 0 && <line {...seg(-SWEEP, BAND_OUT + 6, BAND_IN - 6)} className="meter-divider" strokeWidth={14} />}
      {inner}
      {labels}

      <g className="meter-needle" style={{ transform: `rotate(${needleAngle}deg)`, transformOrigin: `${PX}px ${PY}px` }}>
        <line x1={PX} y1={PY} x2={PX} y2={PY - needleLen} strokeWidth={13} strokeLinecap="butt" />
      </g>

      <circle cx={PX} cy={PY} r={85} className="meter-hub-outer" strokeWidth={4} />
      {[[0, -68], [68, 0], [0, 68], [-68, 0]].map(([dx, dy]) => (
        <circle key={`${dx},${dy}`} cx={PX + dx} cy={PY + dy} r={6} className="meter-hub-dot" strokeWidth={3} />
      ))}
      <circle cx={PX} cy={PY} r={50} className="meter-hub-mid" strokeWidth={7} />
      <circle cx={PX} cy={PY} r={28} className="meter-hub" />
      <circle cx={PX} cy={PY} r={13} className="meter-hub-core" />
    </svg>
  )
}
