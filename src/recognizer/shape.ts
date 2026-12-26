// Demo handwriting recognizer: compares the drawn ink against every candidate glyph
// rendered from a thin font, using a symmetric chamfer distance on normalized point
// clouds. No training data, no network, works for any glyph the font can render.
export type Pt = [number, number]
export interface Match { glyph: string; score: number }

const GRID = 36
const TEMPLATE_FONT = "300 120px 'Nunito Variable'"
const cache = new Map<string, Pt[]>()

/** Scale to a unit box (aspect preserved, centered) and snap to a grid, deduped. */
function normalize(pts: Pt[]): Pt[] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }
  const s = Math.max(x1 - x0, y1 - y0, 1e-6)
  const ox = (1 - (x1 - x0) / s) / 2, oy = (1 - (y1 - y0) / s) / 2
  const seen = new Set<number>(), out: Pt[] = []
  for (const [x, y] of pts) {
    const gx = Math.round(((x - x0) / s + ox) * GRID), gy = Math.round(((y - y0) / s + oy) * GRID)
    const k = gx * 100 + gy
    if (!seen.has(k)) { seen.add(k); out.push([gx / GRID, gy / GRID]) }
  }
  return out
}

export async function glyphPoints(glyph: string, font = TEMPLATE_FONT): Promise<Pt[]> {
  await document.fonts.load(font, glyph)
  const c = document.createElement('canvas')
  c.width = 120 * glyph.length + 80; c.height = 200
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.font = font; g.textBaseline = 'alphabetic'; g.fillText(glyph, 40, 150)
  const d = g.getImageData(0, 0, c.width, c.height).data
  const pts: Pt[] = []
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 128) pts.push([x, y])
  return normalize(pts)
}

async function template(glyph: string) {
  let t = cache.get(glyph)
  if (!t) { t = await glyphPoints(glyph); cache.set(glyph, t) }
  return t
}

function oneWay(a: Pt[], b: Pt[]) {
  let sum = 0
  for (const [ax, ay] of a) {
    let best = Infinity
    for (const [bx, by] of b) { const d = (ax - bx) ** 2 + (ay - by) ** 2; if (d < best) best = d }
    sum += Math.sqrt(best)
  }
  return sum / a.length
}

/** Densify strokes so fast finger movement does not leave gaps. */
export function inkPoints(strokes: Pt[][]): Pt[] {
  const out: Pt[] = []
  for (const s of strokes) {
    if (s.length === 1) out.push(s[0])
    for (let i = 1; i < s.length; i++) {
      const [x0, y0] = s[i - 1], [x1, y1] = s[i]
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)))
      for (let k = 0; k <= n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n])
    }
  }
  return out
}

export async function recognizePoints(raw: Pt[], candidates: string[]): Promise<Match[]> {
  const ink = normalize(raw)
  const out: Match[] = []
  for (const glyph of candidates) {
    const t = await template(glyph)
    out.push({ glyph, score: oneWay(ink, t) + oneWay(t, ink) })
  }
  return out.sort((a, b) => a.score - b.score)
}

export const recognize = (strokes: Pt[][], candidates: string[]) => recognizePoints(inkPoints(strokes), candidates)

if (import.meta.env.DEV) Object.assign(window, { __rec: { glyphPoints, recognizePoints } })
