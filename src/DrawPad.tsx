import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { motion, useAnimate } from 'motion/react'
import type { Pt } from './recognizer/index.ts'

interface Props {
  locked: boolean
  /** When set, the ink is replaced by the clean glyph (round solved). */
  solvedGlyph?: string
  /** Increment to wiggle + clear (wrong answer). */
  wiggle: number
  auto: boolean
  pauseMs: number
  /** `final` is false for the early look after a short pause: accept if it is right, otherwise keep waiting. */
  onSubmit: (strokes: Pt[][], el: HTMLElement, final: boolean) => void
  onInk?: () => void
}

/** Extra quiet time, after the first look, before ink that is still wrong is turned down. */
const REJECT_AFTER_MS = 2500

export function DrawPad({ locked, solvedGlyph, wiggle, auto, pauseMs, onSubmit, onInk }: Props) {
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const [strokes, setStrokes] = useState<Pt[][]>([])
  const ref = useRef<Pt[][]>([])
  const drawing = useRef(false)
  const timer = useRef(0)
  const commit = () => setStrokes(ref.current.map((s) => [...s]))
  const clear = () => { clearTimeout(timer.current); ref.current = []; commit() }
  const submit = (final = true) => {
    clearTimeout(timer.current)
    if (ref.current.length && scope.current) onSubmit(ref.current, scope.current, final)
  }
  // A letter of several strokes may be only half drawn when she pauses: a right answer is taken
  // straight away, a wrong one only after she has clearly stopped.
  const settle = () => {
    submit(false)
    timer.current = window.setTimeout(submit, REJECT_AFTER_MS)
  }

  useEffect(() => {
    if (!wiggle) return
    void animate(scope.current, { x: [0, -16, 16, -10, 10, 0], rotate: [0, -2, 2, -1, 1, 0] }, { duration: 0.5 }).then(clear)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wiggle])
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { if (solvedGlyph) clearTimeout(timer.current) }, [solvedGlyph])

  const at = (e: PointerEvent<SVGSVGElement>): Pt => {
    const r = e.currentTarget.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100]
  }
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (locked || solvedGlyph) return
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* synthetic pointer */ }
    clearTimeout(timer.current)
    drawing.current = true
    ref.current.push([at(e)]); commit(); onInk?.()
  }
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!drawing.current) return
    ref.current[ref.current.length - 1].push(at(e)); commit()
  }
  const up = () => {
    if (!drawing.current) return
    drawing.current = false
    if (auto) timer.current = window.setTimeout(settle, pauseMs)
  }

  return (
    <div className="padcol">
      <div ref={scope} className="pad" data-locked={locked} data-solved={!!solvedGlyph}>
        <svg viewBox="0 0 100 100" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <rect x="6" y="6" width="88" height="88" rx="10" className="guide" />
          {!solvedGlyph && strokes.map((s, i) =>
            s.length === 1
              ? <circle key={i} cx={s[0][0]} cy={s[0][1]} r="2.4" className="dot" />
              : <polyline key={i} points={s.map((p) => p.join(',')).join(' ')} className="ink" />)}
        </svg>
        {solvedGlyph && (
          <motion.span className="solved" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 12 }}>{solvedGlyph}</motion.span>
        )}
      </div>
      <div className="padbtns">
        <motion.button className="pbtn" whileTap={{ scale: 0.85 }} onPointerDown={clear} aria-label="clear">
          <svg viewBox="0 0 100 100"><path d="M30 30 L70 70 M70 30 L30 70" /></svg>
        </motion.button>
        {!auto && (
          <motion.button className="pbtn ok" whileTap={{ scale: 0.85 }} onPointerDown={() => submit()} aria-label="done">
            <svg viewBox="0 0 100 100"><path d="M24 54 L43 72 L78 32" /></svg>
          </motion.button>
        )}
      </div>
    </div>
  )
}
