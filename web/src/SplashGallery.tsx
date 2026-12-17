import { useState } from 'react'
import { BadgeSplash } from './components/BadgeSplash'
import type { BadgeUnlock } from './types'

/**
 * Preview only (browser, ?gallery=splash): every badge splash, one per tier, as small phone frames,
 * so they can be reviewed side by side. Tap a frame to play that splash full screen with its
 * animation; Replay runs it again and "Nice" returns to the gallery. Never reached in the app.
 */
export function SplashGallery({ unlocks }: { unlocks: BadgeUnlock[] }) {
  const [playing, setPlaying] = useState<BadgeUnlock | null>(null)
  const [run, setRun] = useState(0)

  if (playing) {
    return (
      <div className="gallery-play">
        <div className="gallery-bar"><button onClick={() => setRun(r => r + 1)}>↻ Replay</button></div>
        <BadgeSplash key={run} unlock={playing} onNext={() => setPlaying(null)} />
      </div>
    )
  }

  const rows = new Map<string, BadgeUnlock[]>()
  unlocks.forEach(u => rows.set(u.id, [...(rows.get(u.id) ?? []), u]))
  return (
    <div className="gallery">
      {[...rows.values()].map(list => (
        <div className="gallery-row" key={list[0].id}>
          {list.map(u => (
            <div className="gallery-frame" key={u.tier} role="button" tabIndex={0} aria-label={`Play ${u.title}`}
              onClick={() => setPlaying(u)} onKeyDown={e => { if (e.key === 'Enter') setPlaying(u) }}>
              <div className="gallery-phone" aria-hidden><BadgeSplash unlock={u} countUp={false} onNext={() => {}} /></div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
