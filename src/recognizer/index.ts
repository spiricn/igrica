import { classifyPoints, makeModel } from './model.ts'
import type { Model, Pt } from './model.ts'
import { inkPoints, recognize as shapeRecognize } from './shape.ts'

export type { Pt }
export type Engine = 'model' | 'shape'
export type Level = 'lenient' | 'normal' | 'strict'
export interface Verdict { ok: boolean; rank: number; top: { glyph: string; score: number }[]; targetScore: number; ms: number }

let model: Promise<Model> | undefined
export const loadModel = () => (model ??= Promise.all([
  fetch(`${import.meta.env.BASE_URL}glyph-model/model.json`).then((r) => r.json()),
  fetch(`${import.meta.env.BASE_URL}glyph-model/weights.bin`).then((r) => r.arrayBuffer()),
]).then(([j, b]) => makeModel(j, b)))

const RANK = { strict: 1, normal: 2, lenient: 3 }
/** Minimum probability of the expected glyph (model) / maximum distance (shape matcher). */
const MIN_P = { strict: 0.5, normal: 0.15, lenient: 0.05 }
const MAX_DIST = 0.2

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

/** Group strokes into side-by-side clusters, so "10" is read as two digits. */
function columns(strokes: Pt[][]): Pt[][][] {
  const spans = strokes.map((s) => ({ s, lo: Math.min(...s.map((p) => p[0])), hi: Math.max(...s.map((p) => p[0])) })).sort((a, b) => a.lo - b.lo)
  const groups: { ss: Pt[][]; hi: number }[] = []
  for (const sp of spans) {
    const g = groups[groups.length - 1]
    if (g && sp.lo < g.hi + 5) { g.ss.push(sp.s); g.hi = Math.max(g.hi, sp.hi) } else groups.push({ ss: [sp.s], hi: sp.hi })
  }
  return groups.map((g) => g.ss)
}

async function modelScores(strokes: Pt[][], candidates: string[]) {
  const m = await loadModel()
  if (!candidates.includes('10')) return classifyPoints(m, inkPoints(strokes), candidates)
  // numerals: one cluster of ink is a digit; two clusters can only be "10"
  const cols = columns(strokes)
  if (cols.length === 2) {
    const a = classifyPoints(m, inkPoints(cols[0]), DIGITS), b = classifyPoints(m, inkPoints(cols[1]), DIGITS)
    const ten = a.find((x) => x.glyph === '1')!.p * b.find((x) => x.glyph === '0')!.p
    const whole = classifyPoints(m, inkPoints(strokes), DIGITS).map((x) => ({ ...x, p: x.p * (1 - ten) }))
    return [{ glyph: '10', p: ten }, ...whole].sort((x, y) => y.p - x.p)
  }
  return [...classifyPoints(m, inkPoints(strokes), DIGITS), { glyph: '10', p: 0 }]
}

/** Is this ink an acceptable `target`? The app always knows what she was asked to write. */
export async function judge(engine: Engine, strokes: Pt[][], candidates: string[], target: string, level: Level): Promise<Verdict> {
  const t0 = performance.now()
  if (engine === 'model') {
    const r = await modelScores(strokes, candidates)
    const rank = r.findIndex((x) => x.glyph === target), p = r[rank].p
    return { ok: rank < RANK[level] && p >= MIN_P[level], rank, top: r.slice(0, 4).map((x) => ({ glyph: x.glyph, score: x.p })), targetScore: p, ms: performance.now() - t0 }
  }
  const r = await shapeRecognize(strokes, candidates)
  const rank = r.findIndex((x) => x.glyph === target)
  return { ok: rank < RANK[level] && r[rank].score < MAX_DIST, rank, top: r.slice(0, 4), targetScore: r[rank].score, ms: performance.now() - t0 }
}
