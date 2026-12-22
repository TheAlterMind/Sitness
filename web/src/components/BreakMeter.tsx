import { useId } from 'react'

/**
 * Breaks done today as a needle meter, in six designs taken from the concept sheet (Settings →
 * Appearance → Breaks meter). All six share one geometry, measured from the concept (panel
 * 1430 × 980): a wide, flat scale arc whose centre sits well below the needle pivot. The scale runs
 * from 0 to the day's goal, a long tick per whole break; the needle and the lit parts sit at the count.
 * No panels or frames: every design sits straight on the page.
 */
const AX = 715, AY = 992          // centre of the scale arcs (below the pivot)
const PX = 715, PY = 805          // needle pivot
const R_OUT = 712                 // outer scale line; long ticks rise from it
const R_IN = 677                  // inner scale line; short ticks hang from it
const BAND_OUT = 675, BAND_IN = 633
const R_LABEL = 578
const SWEEP = 44.6                // degrees either side of upright
const BASE_W = 1190               // width of the cropped view of version 3; others scale from it

const rad = (d: number) => (d * Math.PI) / 180
function at(angleDeg: number, r: number, cx = AX, cy = AY) {
  return { x: cx + r * Math.sin(rad(angleDeg)), y: cy - r * Math.cos(rad(angleDeg)) }
}
function arc(from: number, to: number, r: number, cx = AX, cy = AY) {
  const a = at(from, r, cx, cy), b = at(to, r, cx, cy)
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} A ${r} ${r} 0 0 1 ${b.x.toFixed(1)} ${b.y.toFixed(1)}`
}
function ring(from: number, to: number, r1: number, r2: number) {
  const a = at(from, r2), b = at(to, r2), c = at(to, r1), d = at(from, r1)
  return `M ${a.x} ${a.y} A ${r2} ${r2} 0 0 1 ${b.x} ${b.y} L ${c.x} ${c.y} A ${r1} ${r1} 0 0 0 ${d.x} ${d.y} Z`
}
function seg(ang: number, r1: number, r2: number, cx = AX, cy = AY) {
  const a = at(ang, r1, cx, cy), b = at(ang, r2, cx, cy)
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
}

// Where a number's ink centre sits relative to its start/baseline origin, measured in the page's font,
// so rotated numbers are placed by their visible digit and mirror exactly.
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
    res = { x: (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, y: (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2 }
  }
  inkCache.set(key, res)
  return res
}
function Label({ text, ang, r, size, className, cx = AX, cy = AY }:
  { text: string; ang: number; r: number; size: number; className: string; cx?: number; cy?: number }) {
  const p = at(ang, r, cx, cy)
  const ink = inkCentre(text, size)
  return (
    <text x={p.x - ink.x} y={p.y - ink.y} transform={`rotate(${ang.toFixed(2)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
      className={className} fontSize={size}>{text}</text>
  )
}
function Screw({ x, y, r = 28, cross = false }: { x: number; y: number; r?: number; cross?: boolean }) {
  const d = r * 0.6
  return (
    <g>
      <circle cx={x} cy={y} r={r} className="meter-screw" strokeWidth={5} />
      {cross
        ? <><line x1={x - d} y1={y - d} x2={x + d} y2={y + d} className="meter-screw-slot" strokeWidth={7} />
            <line x1={x - d} y1={y + d} x2={x + d} y2={y - d} className="meter-screw-slot" strokeWidth={7} /></>
        : <line x1={x - d} y1={y + d} x2={x + d} y2={y - d} className="meter-screw-slot" strokeWidth={8} />}
    </g>
  )
}

const VIEWS: Record<number, [number, number, number, number]> = {
  1: [120, 150, 1190, 750],
  2: [120, 150, 1190, 750],
  3: [120, 150, 1190, 750],
  4: [120, 50, 1190, 910],
  5: [120, 150, 1190, 780],      // room for the needle's tail
  6: [90, 140, 1250, 830],       // the wider outer arc and the counterweight
}

export function BreakMeter({ value, goal, variant = 3 }: { value: number; goal: number; variant?: number }) {
  const v = VIEWS[variant] ? variant : 3
  const hatchId = `meter-hatch-${useId().replace(/:/g, '')}`
  const max = Math.max(1, goal)
  const shown = Math.min(Math.max(0, value), max)
  const angleOf = (n: number) => -SWEEP + (2 * SWEEP * n) / max
  const lit = (n: number) => shown > 0 && n <= shown + 1e-6
  const cls = (n: number) => (lit(n) ? 'meter-lit' : 'meter-dim')
  const end = angleOf(shown)
  const fontSize = max <= 10 ? 66 : max <= 14 ? 56 : 46

  // ---- shared parts -------------------------------------------------------------------------
  /** The outer line, lit up to the count. */
  const outerLine = (w = 7) => (
    <>
      <path d={arc(-SWEEP, SWEEP, R_OUT)} className="meter-dim" strokeWidth={w} fill="none" />
      {shown > 0 && <path d={arc(-SWEEP, end, R_OUT)} className="meter-lit" strokeWidth={w} fill="none" />}
    </>
  )
  /** Ticks rising from the outer line: long on whole breaks, `per - 1` short ones between. */
  const outerTicks = (o: { per: number; major: number; minor: number; endLen: number; mw: number; nw: number; mid?: number }) => {
    const items: JSX.Element[] = []
    for (let i = 0; i <= max * o.per; i++) {
      const n = i / o.per
      const isMajor = i % o.per === 0
      const isEnd = i === 0 || i === max * o.per
      const isMid = !isMajor && o.mid && o.per % 2 === 0 && i % (o.per / 2) === 0
      const len = isEnd ? o.endLen : isMajor ? o.major : isMid ? o.mid! : o.minor
      items.push(<line key={i} {...seg(angleOf(n), R_OUT - 4, R_OUT + len)} className={cls(n)}
        strokeWidth={isMajor ? o.mw : o.nw} />)
    }
    return items
  }
  const minorPer = max <= 10 ? 5 : max <= 16 ? 2 : 1
  /** The inner line, optionally with its hooked right end, lit up to the count. */
  const innerLine = (hook: boolean) => {
    const e = at(SWEEP, R_IN), t = seg(SWEEP, R_IN, R_IN - 40)
    return (
      <>
        <path d={arc(-SWEEP, SWEEP, R_IN)} className="meter-dim" strokeWidth={6} fill="none" />
        {hook && <line x1={e.x} y1={e.y} x2={t.x2} y2={t.y2} className="meter-dim" strokeWidth={7} />}
        {shown > 0 && <path d={arc(-SWEEP, end, R_IN)} className="meter-lit" strokeWidth={6} fill="none" />}
      </>
    )
  }
  /** Short ticks hanging from the inner line on every half break (dark dividers where lit). */
  const innerTicks = () => {
    const items: JSX.Element[] = []
    for (let i = 1; i < max * 2; i++) {
      const n = i / 2
      items.push(<line key={i} {...seg(angleOf(n), R_IN, R_IN - 34)}
        className={lit(n) && n < shown ? 'meter-divider' : 'meter-dim'} strokeWidth={7} />)
    }
    return items
  }
  const solidBand = () => shown > 0 && (
    <>
      <path d={ring(-SWEEP, end, BAND_IN, BAND_OUT)} className="meter-band" />
      <line {...seg(-SWEEP, BAND_OUT + 6, BAND_IN - 6)} className="meter-divider" strokeWidth={14} />
    </>
  )
  const hatched = (r1: number, r2: number) => shown > 0 && (
    <path d={ring(-SWEEP, end, r1, r2)} fill={`url(#${hatchId})`} className="meter-hatch-edge" strokeWidth={3} />
  )
  const labels = (from: number, r = R_LABEL) => {
    const items: JSX.Element[] = []
    for (let n = from; n <= max; n++) {
      items.push(<Label key={n} text={String(n)} ang={angleOf(n)} r={r} size={fontSize}
        className={lit(n) ? 'meter-label lit' : 'meter-label'} />)
    }
    return items
  }
  /** The needle: from the pivot to just past the outer line at the count, with optional tail and tip. */
  const needle = (o: { w: number; silver?: boolean; tail?: number; arrow?: boolean; weight?: boolean }) => {
    const tip = at(end, R_OUT + 14)
    const ang = (Math.atan2(tip.x - PX, PY - tip.y) * 180) / Math.PI
    const len = Math.hypot(tip.x - PX, tip.y - PY)
    const tail = o.tail ?? 0
    return (
      <g className={'meter-needle' + (o.silver ? ' silver' : '')}
        style={{ transform: `rotate(${ang}deg)`, transformOrigin: `${PX}px ${PY}px` }}>
        <line x1={PX} y1={PY + tail} x2={PX} y2={PY - len + (o.arrow ? 30 : 0)} strokeWidth={o.w} />
        {o.arrow && <path d={`M ${PX} ${PY - len - 8} L ${PX - 13} ${PY - len + 34} L ${PX + 13} ${PY - len + 34} Z`} className="meter-needle-fill" />}
        {o.weight && <circle cx={PX} cy={PY + tail} r={20} className="meter-needle-fill" />}
      </g>
    )
  }

  // ---- the six designs ----------------------------------------------------------------------
  let body: JSX.Element
  if (v === 1) {
    // Minimal: one line, long ticks only, a thin needle on a small open ring.
    body = (
      <>
        {outerLine(7)}
        {outerTicks({ per: 1, major: 90, minor: 0, endLen: 100, mw: 9, nw: 0 })}
        {needle({ w: 10 })}
        <circle cx={PX} cy={PY} r={22} className="meter-hub-open" strokeWidth={8} />
      </>
    )
  } else if (v === 2) {
    // Framed (its frame since removed): two scale lines, long ticks, numbers, a dot hub in a grey collar.
    body = (
      <>
        {outerLine(7)}
        {outerTicks({ per: 1, major: 90, minor: 0, endLen: 100, mw: 10, nw: 0 })}
        {innerLine(true)}
        {labels(0)}
        {needle({ w: 11 })}
        <circle cx={PX} cy={PY} r={48} className="meter-hub-collar" />
        <circle cx={PX} cy={PY} r={27} className="meter-hub" />
      </>
    )
  } else if (v === 4) {
    // Studio: Classic's scale without the band, a "VU" bracket above, three dots, a curved pivot cover
    // with two screws, and a needle with a tail.
    const vuR = R_OUT + 180, vuA = 22
    const vuL = at(-vuA, vuR), vuRr = at(vuA, vuR)
    const plateC = { x: PX, y: PY + 330 }
    const pa = (deg: number, r: number) => at(deg, r, plateC.x, plateC.y)
    body = (
      <>
        <path d={arc(-vuA, -5, vuR)} className="meter-dim" strokeWidth={6} fill="none" />
        <path d={arc(5, vuA, vuR)} className="meter-dim" strokeWidth={6} fill="none" />
        <line x1={vuL.x} y1={vuL.y} x2={vuL.x + 4} y2={vuL.y + 34} className="meter-dim" strokeWidth={6} />
        <line x1={vuRr.x} y1={vuRr.y} x2={vuRr.x - 4} y2={vuRr.y + 34} className="meter-dim" strokeWidth={6} />
        <text x={AX} y={AY - vuR} className="meter-label" fontSize={56} textAnchor="middle" dominantBaseline="central">VU</text>
        {outerLine(7)}
        {outerTicks({ per: minorPer, major: 96, minor: 42, endLen: 108, mw: 13, nw: 7 })}
        {innerLine(true)}
        {innerTicks()}
        {labels(0)}
        {[-40, 0, 40].map(d => { const p = at(d, 505); return <circle key={d} cx={p.x} cy={p.y} r={11} className="meter-dot" /> })}
        <path d={arc(-38, 38, 300, plateC.x, plateC.y)} className="meter-plate-edge" strokeWidth={130} strokeLinecap="round" fill="none" />
        <path d={arc(-38, 38, 300, plateC.x, plateC.y)} className="meter-plate" strokeWidth={118} strokeLinecap="round" fill="none" />
        <path d={arc(-26, 26, 312, plateC.x, plateC.y)} className="meter-dim" strokeWidth={5} fill="none" />
        <path d={arc(-22, 22, 282, plateC.x, plateC.y)} className="meter-dim" strokeWidth={5} fill="none" />
        <Screw x={pa(-37, 300).x} y={pa(-37, 300).y} r={22} />
        <Screw x={pa(37, 300).x} y={pa(37, 300).y} r={22} />
        {needle({ w: 13, tail: 120 })}
        <circle cx={PX} cy={PY} r={64} className="meter-hub-well" />
        <circle cx={PX} cy={PY} r={30} className="meter-hub-open" strokeWidth={9} />
        <circle cx={PX} cy={PY} r={12} className="meter-hub-core" />
      </>
    )
  } else if (v === 5) {
    // Precision: a fine scale with hatched lit areas, corner brackets on a thin frame, a small
    // "audio level" sub-scale above a raised hub mount, and a silver arrow needle with a tail.
    const subR = 210, subA = 42
    const sub: JSX.Element[] = []
    for (let d = -subA; d <= subA + 0.01; d += 6) {
      const big = Math.round(d) % 18 === 0
      sub.push(<line key={d} {...seg(d, subR, subR + (big ? 34 : 18), PX, PY)} className="meter-dim" strokeWidth={big ? 6 : 4} />)
    }
    body = (
      <>
        {hatched(R_OUT, R_OUT + 64)}
        {outerLine(7)}
        {outerTicks({ per: max <= 10 ? 10 : max <= 16 ? 4 : 2, major: 84, minor: 30, mid: 52, endLen: 96, mw: 9, nw: 4 })}
        {innerLine(false)}
        {hatched(BAND_IN, R_IN)}
        {labels(0)}
        <path d={arc(-subA, subA, subR, PX, PY)} className="meter-dim" strokeWidth={5} fill="none" />
        {sub}
        <Label text="AUDIO LEVEL" ang={32} r={subR + 64} size={40} className="meter-label small" cx={PX} cy={PY} />
        {needle({ w: 8, silver: true, tail: 90, arrow: true })}
        <circle cx={PX} cy={PY} r={44} className="meter-hub-collar" />
        <circle cx={PX} cy={PY} r={24} className="meter-hub-silver" />
        <circle cx={PX} cy={PY} r={9} className="meter-hub-core" />
      </>
    )
  } else if (v === 6) {
    // Instrument: a double-ruled frame with cross-head screws, a hatched main scale over a second,
    // decibel-style scale, a hub bracket with two screws, and a silver needle with a counterweight.
    const dbR = 520
    const db = ['-20', '-10', '-7', '-5', '-3', '-2', '-1', '0']
    const dbA = 38
    const dbTicks: JSX.Element[] = []
    for (let i = 0; i <= 28; i++) {
      const d = -dbA + (2 * dbA * i) / 28
      dbTicks.push(<line key={i} {...seg(d, dbR, dbR - (i % 4 === 0 ? 34 : 18))} className="meter-dim" strokeWidth={i % 4 === 0 ? 6 : 4} />)
    }
    body = (
      <>
        <path d={arc(-SWEEP - 3, SWEEP + 3, R_OUT + 120)} className="meter-dim" strokeWidth={4} fill="none" />
        {hatched(R_OUT, R_OUT + 70)}
        {outerLine(7)}
        {outerTicks({ per: minorPer, major: 96, minor: 42, endLen: 108, mw: 11, nw: 6 })}
        {innerLine(false)}
        {hatched(BAND_IN - 10, R_IN)}
        {labels(0)}
        <path d={arc(-dbA, dbA, dbR)} className="meter-dim" strokeWidth={5} fill="none" />
        {dbTicks}
        {db.map((t, i) => (
          <Label key={t} text={t} ang={-dbA + (2 * dbA * i) / (db.length - 1)} r={dbR - 72} size={44} className="meter-label small" />
        ))}
        <path d={arc(-62, 62, 120, PX, PY)} className="meter-frame" strokeWidth={6} />
        <path d={`M 560 ${PY} H 870`} className="meter-frame" strokeWidth={6} />
        <Screw x={580} y={PY} r={22} cross />
        <Screw x={850} y={PY} r={22} cross />
        {needle({ w: 9, silver: true, tail: 140, weight: true })}
        <circle cx={PX} cy={PY} r={48} className="meter-hub-collar" />
        <circle cx={PX} cy={PY} r={28} className="meter-hub-silver" />
      </>
    )
  } else {
    // Classic (the original choice): two lines, fine ticks, a segmented band and the ringed hub.
    body = (
      <>
        {outerLine(7)}
        {outerTicks({ per: minorPer, major: 96, minor: 42, endLen: 108, mw: 13, nw: 7 })}
        {innerLine(true)}
        {solidBand()}
        {innerTicks()}
        {labels(0)}
        {needle({ w: 13 })}
        <circle cx={PX} cy={PY} r={85} className="meter-hub-outer" strokeWidth={4} />
        {[[0, -68], [68, 0], [0, 68], [-68, 0]].map(([dx, dy]) => (
          <circle key={`${dx},${dy}`} cx={PX + dx} cy={PY + dy} r={6} className="meter-hub-dot" strokeWidth={3} />
        ))}
        <circle cx={PX} cy={PY} r={50} className="meter-hub-mid" strokeWidth={7} />
        <circle cx={PX} cy={PY} r={28} className="meter-hub" />
        <circle cx={PX} cy={PY} r={13} className="meter-hub-core" />
      </>
    )
  }

  const [vx, vy, vw, vh] = VIEWS[v]
  return (
    <svg className="break-meter" viewBox={`${vx} ${vy} ${vw} ${vh}`} role="img"
      style={{ width: `calc(var(--meter-w) * ${(vw / BASE_W).toFixed(3)})` }}
      aria-label={`Breaks today: ${value} of ${goal}`}>
      <defs>
        <pattern id={hatchId} width={18} height={18} patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1={0} y1={0} x2={0} y2={18} className="meter-lit" strokeWidth={7} />
        </pattern>
      </defs>
      {body}
    </svg>
  )
}
