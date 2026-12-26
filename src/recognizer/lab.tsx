// Dev-only bench at /recognizer.html: draw a glyph, see what each engine makes of it.
// Self-contained on purpose (own pad, own styles) so it does not depend on the game UI.
import { StrictMode, useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/nunito'
import { judge } from './index.ts'
import type { Engine, Level, Pt, Verdict } from './index.ts'
import { rasterize } from './model.ts'
import { inkPoints } from './shape.ts'
import './lab.css'

const LETTERS = [...'АБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШ']
const NUMERALS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']
const ENGINES: Engine[] = ['model', 'shape']
const LEVELS: Level[] = ['strict', 'normal', 'lenient']
type Tally = Record<Engine, Record<Level, number>> & { n: number }
const zero = (): Tally => ({ n: 0, model: { strict: 0, normal: 0, lenient: 0 }, shape: { strict: 0, normal: 0, lenient: 0 } })

function Lab() {
  const [target, setTarget] = useState('Ж')
  const [strokes, setStrokes] = useState<Pt[][]>([])
  const [res, setRes] = useState<Record<Engine, Record<Level, Verdict>> | null>(null)
  const [tally, setTally] = useState<Tally>(zero)
  const [misses, setMisses] = useState<string[]>([])
  const ref = useRef<Pt[][]>([]), drawing = useRef(false), preview = useRef<HTMLCanvasElement>(null)
  const candidates = LETTERS.includes(target) ? LETTERS : NUMERALS
  const commit = () => setStrokes(ref.current.map((s) => [...s]))
  const clear = () => { ref.current = []; commit(); setRes(null) }
  const pickTarget = (g: string) => { setTarget(g); clear() }
  const random = () => { const pool = Math.random() < 0.7 ? LETTERS : NUMERALS; pickTarget(pool[Math.floor(Math.random() * pool.length)]) }

  const at = (e: PointerEvent<SVGSVGElement>): Pt => {
    const r = e.currentTarget.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100]
  }
  const down = (e: PointerEvent<SVGSVGElement>) => {
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* synthetic pointer */ }
    drawing.current = true; ref.current.push([at(e)]); commit()
  }
  const move = (e: PointerEvent<SVGSVGElement>) => { if (drawing.current) { ref.current[ref.current.length - 1].push(at(e)); commit() } }
  const up = () => { drawing.current = false }

  const check = async () => {
    if (!ref.current.length) return
    const out = {} as Record<Engine, Record<Level, Verdict>>
    for (const e of ENGINES) { out[e] = {} as Record<Level, Verdict>; for (const l of LEVELS) out[e][l] = await judge(e, ref.current, candidates, target, l) }
    setRes(out)
    setTally((t) => {
      const n: Tally = { n: t.n + 1, model: { ...t.model }, shape: { ...t.shape } }
      for (const e of ENGINES) for (const l of LEVELS) if (out[e][l].ok) n[e][l]++
      return n
    })
    if (!out.model.normal.ok) setMisses((m) => [`${target}→${out.model.normal.top[0].glyph}`, ...m].slice(0, 30))
  }

  useEffect(() => {
    const g = preview.current?.getContext('2d')
    if (!g) return
    g.fillStyle = '#000'; g.fillRect(0, 0, 28, 28)
    if (!strokes.length) return
    const img = rasterize(inkPoints(strokes)), d = g.createImageData(28, 28)
    for (let i = 0; i < 784; i++) { const v = img[i] * 255; d.data.set([v, v, v, 255], i * 4) }
    g.putImageData(d, 0, 0)
  }, [strokes])

  const pct = (x: number) => `${Math.round(x * 100)}%`
  return (
    <div className="lab">
      <h1>Recognizer bench <small>draw the highlighted glyph, press check · the answer is known, as in the game</small></h1>
      <div className="picker">
        {[...LETTERS, ...NUMERALS].map((g) => <button key={g} data-on={g === target} onClick={() => pickTarget(g)}>{g}</button>)}
        <button className="wide" onClick={random}>random</button>
      </div>
      <div className="row">
        <div>
          <div className="pad">
            <span className="ghost">{target}</span>
            <svg viewBox="0 0 100 100" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
              {strokes.map((s, i) => s.length === 1
                ? <circle key={i} cx={s[0][0]} cy={s[0][1]} r="2" />
                : <polyline key={i} points={s.map((p) => p.join(',')).join(' ')} />)}
            </svg>
          </div>
          <div className="btns">
            <button onClick={clear}>clear</button>
            <button className="go" onClick={() => void check()}>check</button>
            <button onClick={random}>next random</button>
          </div>
        </div>
        <div className="side">
          <div className="seen"><canvas ref={preview} width={28} height={28} /><span>what the model sees (28×28)</span></div>
          {res && ENGINES.map((e) => {
            const v = res[e].normal
            return (
              <div className="verdict" key={e}>
                <b>{e}</b> <span className="ms">{v.ms.toFixed(0)} ms</span>
                <div className="tops">{v.top.map((m) => <span key={m.glyph} data-hit={m.glyph === target}>{m.glyph} <i>{e === 'model' ? pct(m.score) : m.score.toFixed(3)}</i></span>)}</div>
                <div className="levels">target rank {v.rank + 1} · {LEVELS.map((l) => <span key={l} data-ok={res[e][l].ok}>{l} {res[e][l].ok ? '✓' : '✗'}</span>)}</div>
              </div>
            )
          })}
          <table>
            <thead><tr><th>accepted of {tally.n}</th>{LEVELS.map((l) => <th key={l}>{l}</th>)}</tr></thead>
            <tbody>{ENGINES.map((e) => <tr key={e}><td>{e}</td>{LEVELS.map((l) => <td key={l}>{tally[e][l]}</td>)}</tr>)}</tbody>
          </table>
          {misses.length > 0 && <p className="misses">model misses (asked→saw): {misses.join('  ')}</p>}
          <button onClick={() => { setTally(zero()); setMisses([]) }}>reset tally</button>
        </div>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><Lab /></StrictMode>)
