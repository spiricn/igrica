import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { sfx } from './sfx.ts'

/** The family dog drops in now and then, purely for a laugh. She never blocks the game: taps pass through her. */
type Kind = 'peek' | 'scurry' | 'nose' | 'scare'
type Side = 'bottom' | 'top' | 'left' | 'right'
interface Gag { id: number; kind: Kind; side: Side; at: number; flip: boolean }

const KINDS: Kind[] = ['peek', 'peek', 'scurry', 'scurry', 'nose', 'scare']
const SIDES: Side[] = ['bottom', 'bottom', 'left', 'right', 'top']
// rare enough to stay a surprise: a first visit after a minute or so, then every few minutes
const FIRST_MS = [50_000, 100_000] as const
const NEXT_MS = [120_000, 240_000] as const
const img = (name: string) => `${import.meta.env.BASE_URL}dog/${name}.webp`
const between = ([lo, hi]: readonly [number, number]) => lo + Math.random() * (hi - lo)
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]

let seq = 0
const makeGag = (kind: Kind = pick(KINDS)): Gag =>
  ({ id: ++seq, kind, side: pick(SIDES), at: 12 + Math.random() * 60, flip: Math.random() < 0.5 })

/** `poke`: bump it to call her in right now (the bear was tapped a few times). */
export function Dog({ active, poke }: { active: boolean; poke: number }) {
  const [gag, setGag] = useState<Gag | null>(null)
  const [shown, setShown] = useState(0)

  useEffect(() => {
    if (!active || gag) return
    const t = window.setTimeout(() => setGag(makeGag()), between(shown ? NEXT_MS : FIRST_MS))
    return () => clearTimeout(t)
  }, [active, gag, shown])

  useEffect(() => {
    if (poke && active) setGag((g) => g ?? makeGag())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poke])

  useEffect(() => {
    if (!gag) return
    if (gag.kind === 'peek') sfx.boing()
    if (gag.kind === 'scurry') sfx.patter()
    if (gag.kind === 'nose') sfx.sniff()
    if (gag.kind === 'scare') sfx.scream()
    const yip = gag.kind === 'peek' ? window.setTimeout(() => sfx.yip(), 650) : 0
    return () => clearTimeout(yip)
  }, [gag])

  // For trying the gags out by hand in development: __dog('nose')
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __dog?: (k?: Kind) => void }
    w.__dog = (k) => setGag(makeGag(k))
    return () => { delete w.__dog }
  }, [])

  if (!gag || !active) return null
  const done = () => { setGag(null); setShown((n) => n + 1) }

  if (gag.kind === 'scurry') {
    // the photo faces left, so she is mirrored when running to the right
    const [from, to] = gag.flip ? ['-30cqw', '105cqw'] : ['105cqw', '-30cqw']
    return (
      <motion.div key={gag.id} className="dog scurry" initial={{ x: from }} animate={{ x: to }}
        transition={{ duration: 1.7, ease: 'linear' }} onAnimationComplete={done}>
        <motion.img src={img('full')} alt="" draggable={false} style={{ scaleX: gag.flip ? -1 : 1 }}
          animate={{ y: ['0%', '-9%', '0%'], rotate: [-4, 4, -4] }} transition={{ duration: 0.22, repeat: Infinity, ease: 'easeInOut' }} />
      </motion.div>
    )
  }

  if (gag.kind === 'nose') {
    return (
      <motion.div key={gag.id} className="dog nose" initial={{ y: '110%' }}
        animate={{ y: ['110%', '0%', '0%', '110%'], scale: [1, 1, 1.12, 1] }}
        transition={{ duration: 2.4, times: [0, 0.25, 0.7, 1], ease: 'easeInOut' }} onAnimationComplete={done}>
        <motion.img src={img('nose')} alt="" draggable={false}
          animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 0.3, repeat: Infinity }} />
      </motion.div>
    )
  }

  if (gag.kind === 'scare') {
    // she wanders in, gets a fright, yelps with a little shiver and slips away upwards
    return (
      <motion.div key={gag.id} className="dog scare" style={{ left: `${10 + gag.at * 0.75}cqw` }}
        initial={{ y: '120%', scale: 1 }}
        animate={{ y: ['120%', '0%', '0%', '-5%', '-420%'], scale: [1, 1, 1, 1.08, 0.85] }}
        transition={{ duration: 2.8, times: [0, 0.2, 0.3, 0.72, 1], ease: 'easeInOut' }} onAnimationComplete={done}>
        <motion.img src={img('scared')} alt="" draggable={false}
          animate={{ rotate: [0, -3, 3, -3, 0] }}
          transition={{ duration: 0.5, repeat: 2, delay: 0.75, ease: 'easeInOut' }} />
      </motion.div>
    )
  }

  // peek: her head rises over one edge of the screen, tilts, and ducks back
  const along = gag.side === 'bottom' || gag.side === 'top' ? { left: `${gag.at}cqw` } : { top: `${gag.at * 0.6}cqw` }
  return (
    <div key={gag.id} className="dog peek" data-side={gag.side} style={along}>
      <motion.img src={img('head')} alt="" draggable={false} initial={{ y: '100%' }}
        animate={{ y: ['100%', '22%', '22%', '100%'], rotate: [0, 0, gag.flip ? 14 : -14, 0] }}
        transition={{ duration: 2.2, times: [0, 0.2, 0.75, 1], ease: 'easeInOut' }} onAnimationComplete={done} />
    </div>
  )
}
