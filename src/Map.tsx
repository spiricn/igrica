import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { animate, motion } from 'motion/react'
import { Ambient } from './Ambient.tsx'
import { REGION_LEGS, STEPS, decorOfLeg, region, regionAtX, regionOfLeg, stepAtX, stepXY } from './journey.ts'
import { sfx } from './sfx.ts'
import { moji } from './theme.ts'

const WALK_S = 2.8
/** Strolling about the map by tapping: steps per second. */
const STROLL_SPEED = 5
/** Where on the screen the walker is kept while the map follows her, in cqw from the left. */
const FOLLOW_X = 40
const walker = `${import.meta.env.BASE_URL}dog/full.webp`
/** How far past the region she is in the map can be scrolled, in cqw: a glimpse of what comes next. */
const PEEK = 70

interface Props {
  /** Landmarks reached so far. */
  at: number
  /** She has just finished a path: walk her from the previous landmark to this one. */
  arriving: boolean
  onArrived: (el: Element) => void
}

export function TripMap({ at, arriving, onArrived }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const dog = useRef<HTMLDivElement>(null)
  const [walking, setWalking] = useState(arriving)
  const [reached, setReached] = useState(arriving ? at - 1 : at)
  /** She faces the way she walks; the road leads right. */
  const [left, setLeft] = useState(false)
  /** The region in the middle of the screen: only it and its neighbours are drawn. */
  const [mid, setMid] = useState(regionOfLeg(arriving ? at - 1 : at))
  const here = useRef((arriving ? at - 1 : at) * STEPS)
  const stroll = useRef<{ stop: () => void } | null>(null)

  const place = (step: number, follow: boolean) => {
    const [x, y] = stepXY(step)
    here.current = step
    if (dog.current) { dog.current.style.left = `${x}cqw`; dog.current.style.top = `${y}cqw` }
    const el = scroller.current
    if (follow && el) el.scrollLeft = ((x - FOLLOW_X) * el.clientWidth) / 100
  }

  useLayoutEffect(() => { place((arriving ? at - 1 : at) * STEPS, true) // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!arriving) return
    sfx.patter()
    const walk = animate((at - 1) * STEPS, at * STEPS, {
      duration: WALK_S, ease: 'easeInOut', delay: 0.5,
      onUpdate: (s) => place(s, true),
      onComplete: () => {
        setWalking(false); setReached(at)
        const mark = scroller.current?.querySelector(`[data-leg="${at - 1}"]`)
        if (mark) onArrived(mark)
      },
    })
    return () => walk.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const lookUp = () => {
    const el = scroller.current
    if (el) setMid(regionAtX(((el.scrollLeft + el.clientWidth / 2) / el.clientWidth) * 100))
  }
  useEffect(lookUp, [])
  useEffect(() => () => stroll.current?.stop(), [])

  /** A tap anywhere on the map: she trots along the road to the nearest step she has already reached. */
  const tap = (e: MouseEvent<HTMLDivElement>) => {
    const el = scroller.current
    if (!el || walking && !stroll.current) return
    const x = ((e.clientX - el.getBoundingClientRect().left + el.scrollLeft) / el.clientWidth) * 100
    const to = Math.max(0, Math.min(reached * STEPS, stepAtX(x)))
    const from = here.current
    if (Math.abs(to - from) < 0.5) return
    stroll.current?.stop()
    setLeft(to < from); setWalking(true); sfx.patter()
    stroll.current = animate(from, to, {
      duration: Math.max(0.4, Math.abs(to - from) / STROLL_SPEED), ease: 'linear',
      onUpdate: (s) => place(s, false),
      onComplete: () => { stroll.current = null; setWalking(false) },
    })
  }

  /** The road goes on for ever; the map shows it as far as the start of the region after hers. */
  const last = regionOfLeg(at) + 1
  const worldW = region(last).from + PEEK
  const shown = [mid - 1, mid, mid + 1].filter((r) => r >= 0 && r <= last).map(region)
  const sky = region(Math.min(mid, last))
  const night = sky.kind === 'space' || sky.variant === 'night'
  const x0 = shown[0].from, x1 = Math.min(shown[shown.length - 1].to, worldW)
  const legs = shown.flatMap((r) => Array.from({ length: REGION_LEGS }, (_, i) => r.index * REGION_LEGS + i))
  const steps = Array.from({ length: legs.length * STEPS + 8 }, (_, i) => legs[0] * STEPS + i)

  return (
    <div ref={scroller} className="map" onScroll={lookUp} onClick={tap}>
      <div className="sky"><img key={night ? 'moon' : 'sun'} data-kind={night ? 'space' : sky.kind} data-variant={sky.variant}
        src={moji(night ? '1F319' : '1F31E')} alt="" draggable={false} /></div>
      <div className="world" style={{ width: `${worldW}cqw` }}>
        {shown.map((r) => (
          <div key={r.index} className={`amb amb-${r.kind}`} style={{
            left: `${r.from}cqw`, width: `${Math.min(r.to, worldW) - r.from}cqw`,
            // the colour of the place before runs a little way in, so one place fades into the next
            background: r.index ? `linear-gradient(to right, ${region(r.index - 1).bg}, ${r.bg} 12cqw)` : r.bg,
          }}>
            <Ambient region={r} />
          </div>
        ))}
        <svg className="road" viewBox={`${x0} 0 ${x1 - x0} 75`} style={{ left: `${x0}cqw`, width: `${x1 - x0}cqw` }}>
          <path d={steps.map((s, i) => `${i ? 'L' : 'M'}${stepXY(s).join(' ')}`).join(' ')} className="track" />
          {steps.map((s) => {
            const [x, y] = stepXY(s)
            return <circle key={s} cx={x} cy={y} r={s % STEPS === 0 ? 1.7 : 0.9}
              fill={s <= reached * STEPS ? 'var(--correct)' : region(regionOfLeg(Math.floor(s / STEPS))).road} />
          })}
        </svg>
        {legs.flatMap((leg) => decorOfLeg(leg).map((d, j) => (
          <img key={`${leg}.${j}`} className="decor" src={moji(d.pic)} alt="" draggable={false}
            style={{ left: `${d.x}cqw`, top: `${d.y}cqw`, width: `${d.size}cqw` }} />
        )))}
        {legs.map((leg) => {
          const [x, y] = stepXY((leg + 1) * STEPS)
          const here = leg < reached
          return (
            <motion.img key={leg} className="mark" data-leg={leg} data-reached={here} data-next={leg === reached}
              data-emblem={leg % REGION_LEGS === REGION_LEGS - 1} src={moji(region(regionOfLeg(leg)).marks[leg % REGION_LEGS])} alt="" draggable={false}
              style={{ left: `${x}cqw`, top: `${y}cqw` }}
              animate={here && leg === at - 1 && arriving ? { scale: [1, 1.6, 1] } : { scale: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 9 }} />
          )
        })}
        <div ref={dog} className="walker" data-left={left}>
          <motion.img src={walker} alt="" draggable={false}
            animate={walking ? { y: ['0%', '-10%', '0%'], rotate: [-4, 4, -4] } : { y: '0%', rotate: 0 }}
            transition={walking ? { duration: 0.24, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }} />
        </div>
      </div>
    </div>
  )
}
