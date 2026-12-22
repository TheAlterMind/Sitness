import { useEffect, useRef } from 'react'
import { Button, Dialog, Swiper, Toast } from 'antd-mobile'
import type { SwiperRef } from 'antd-mobile'
import { api } from '../bridge'
import { friendlyError } from '../errors'
import { CloseIcon, ExerciseIcon } from '../components/Icons'
import { Vessel } from '../components/Vessel'
import { clock } from '../format'
import { usePoll } from '../hooks'
import { getAccent, getIsDark } from '../theme'

// One set of pictures per accent colour: the violet originals, and teal, amber and coral versions
// recoloured from them (named <exercise>-<accent>.jpg). Bundled, so the app stays offline.
const FILES = import.meta.glob('../assets/exercises/*.jpg', { eager: true, import: 'default' }) as Record<string, string>
// Each also has a -light version drawn on a white ground for the light theme.
function picture(id: string, accent: string, dark: boolean): string | undefined {
  const name = accent === 'violet' ? id : `${id}-${accent}`
  const file = (n: string) => FILES[`../assets/exercises/${n}.jpg`]
  return (dark ? undefined : file(`${name}-light`) ?? file(`${id}-light`)) ?? file(name) ?? file(id)
}

/** Asks to skip. Exposed so the Back button can use the same confirmation. */
export function confirmSkip(done: () => void) {
  Dialog.confirm({
    title: 'Skip this break?',
    content: 'It counts as skipped and resets your combo.',
    confirmText: 'Skip',
    cancelText: 'Keep going',
    onConfirm: () => {
      try { api.skipBreak() } catch (e) { Toast.show({ content: friendlyError(e, 'skip this break') }) }
      done()
    },
  })
}

export function Break({ refresh }: { refresh: () => void }) {
  const [info, pull] = usePoll(api.getBreak, 250)
  const swiper = useRef<SwiperRef>(null)
  const handedOff = useRef(false)

  // "Let's go!": the user has chosen and is getting up. The cards give way to the timer.
  const go = () => {
    try { api.goBreak() } catch (e) { Toast.show({ content: friendlyError(e, 'start the break') }) }
    pull()
  }

  // The break counts (it includes a glass of water) and the reward appears.
  const finish = () => {
    if (handedOff.current) return
    handedOff.current = true
    try { api.finishBreak() } catch (e) { Toast.show({ content: friendlyError(e, 'finish the break') }); handedOff.current = false }
    refresh()
  }

  // When the circle is full the break is over: it counts by itself and the reward appears.
  useEffect(() => {
    if (info && info.stage === 'break' && info.running && info.elapsedMs >= info.totalMs) finish()
  })

  if (!info || info.stage !== 'break') return <div className="page" />

  const exerciseIndex = Math.max(0, info.exercises.findIndex(e => e.id === info.exerciseId))
  const chosen = info.exercises[exerciseIndex]
  const accent = getAccent()
  const dark = getIsDark()

  return (
    <div className="page break">
      <header className="break-head">
        <button className="icon-tile" aria-label="Skip this break" onClick={() => confirmSkip(refresh)}>
          <CloseIcon />
        </button>
      </header>

      {info.running ? (
        <section className="break-hero running">
          <div className="vessel-box">
            <Vessel progress={info.elapsedMs / info.totalMs} />
            <div className="vessel-time">{clock(info.totalMs - info.elapsedMs)}</div>
          </div>
          {chosen && <div className="ex-name center">{chosen.name}</div>}
          <p className="dim center go-note">Put the phone down. Your break counts by itself, and the glass of water is part of it.</p>
        </section>
      ) : (
        <>
          <section className="carousel">
            <Swiper
              ref={swiper}
              defaultIndex={exerciseIndex}
              indicator={() => null}
              slideSize={88}
              trackOffset={6}
              stuckAtBoundary={false}
              onIndexChange={i => { try { api.setExercise(info.exercises[i].id) } catch { /* ignore */ } }}
            >
              {info.exercises.map(ex => (
                <Swiper.Item key={ex.id}>
                  <article className="card exercise">
                    {picture(ex.id, accent, dark)
                      ? <img className="ex-picture" src={picture(ex.id, accent, dark)} alt="" draggable={false} />
                      : <span className="ex-icon"><ExerciseIcon id={ex.id} size={40} /></span>}
                    <div className="ex-body">
                      <div className="ex-meta">
                        <span className="category">{ex.category.toUpperCase()}</span>
                        <span className="dim ex-count">
                          {ex.manualOnly ? 'swipe only'
                            : ex.today > 0 ? `${ex.today} today · ${ex.total} all time` : `${ex.total} all time`}
                        </span>
                      </div>
                      <div className="ex-name">{ex.name}</div>
                      <div className="dim ex-text">{ex.instruction}</div>
                      {!ex.inPool && <div className="dim ex-count">not in your rotation</div>}
                    </div>
                  </article>
                </Swiper.Item>
              ))}
            </Swiper>
            <div className="dots">
              {info.exercises.map((ex, i) => (
                <span key={ex.id} className={'dot' + (i === exerciseIndex ? ' on' : '')} />
              ))}
            </div>
            <div className="dim center hint">swipe to choose an exercise</div>
          </section>

          <footer className="actions single">
            <Button color="primary" size="large" block onClick={go}>Let&apos;s go!</Button>
          </footer>
        </>
      )}
    </div>
  )
}
