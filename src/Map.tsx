import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { animate, motion } from 'motion/react'
import { Ambient } from './Ambient.tsx'
import { DECOR, LEGS, STEPS, TOTAL_LEGS, WORLD_W, kindAtX, roadColor, stepAtX, stepXY, worldBackground } from './journey.ts'
import type { Kind } from './journey.ts'
import { sfx } from './sfx.ts'
import { moji } from './theme.ts'

const WALK_S = 2.8
/** Strolling about the map by tapping: steps per second. */
const STROLL_SPEED = 5
/** Where on the screen the walker is kept while the map follows her, in cqw from the left. */
const FOLLOW_X = 40
const walker = `${import.meta.env.BASE_URL}dog/full.webp`
const BG = worldBackground()
const ROAD = Array.from({ length: TOTAL_LEGS * STEPS + 1 }, (_, i) => stepXY(i))
const ROAD_D = ROAD.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')

interface Props {
  /** Landmarks reached so far on this trip. */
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
  /** Which region fills the screen, for the sun or moon overhead. */
  const [sky, setSky] = useState<Kind>('meadow')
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
    if (el) setSky(kindAtX(((el.scrollLeft + el.clientWidth / 2) / el.clientWidth) * 100))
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

  return (
    <div ref={scroller} className="map" onScroll={lookUp} onClick={tap}>
      <div className="sky"><img key={sky === 'space' ? 'moon' : 'sun'} data-kind={sky} src={moji(sky === 'space' ? '1F319' : '1F31E')} alt="" draggable={false} /></div>
      <div className="world" style={{ width: `${WORLD_W}cqw`, background: BG }}>
        <Ambient />
        <svg className="road" viewBox={`0 0 ${WORLD_W} 75`} style={{ width: `${WORLD_W}cqw` }}>
          <path d={ROAD_D} className="track" />
          {ROAD.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % STEPS === 0 ? 1.7 : 0.9}
              fill={i <= reached * STEPS ? 'var(--correct)' : roadColor(Math.floor(i / STEPS))} />
          ))}
        </svg>
        {DECOR.map((d, i) => (
          <img key={i} className="decor" src={moji(d.pic)} alt="" draggable={false}
            style={{ left: `${d.x}cqw`, top: `${d.y}cqw`, width: `${d.size}cqw` }} />
        ))}
        {LEGS.map((l, leg) => {
          const [x, y] = stepXY((leg + 1) * STEPS)
          const here = leg < reached
          return (
            <motion.img key={leg} className="mark" data-leg={leg} data-reached={here} data-next={leg === reached} src={moji(l.pic)} alt="" draggable={false}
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
