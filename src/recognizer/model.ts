// Offline glyph classifier: a small CNN trained by tools/recognizer (MNIST + CoMNIST + fonts).
// Pure functions only, no DOM, so the same code runs under Vitest/Node for parity checks.
// rasterize() must stay in sync with render() in tools/recognizer/common.py.
export type Pt = [number, number]
interface Tensor { shape: number[]; data: Float32Array }
export interface Model { classes: string[]; w: Record<string, Tensor>; parity: { input: number[]; logits: number[] } }

const SIZE = 28, BOX = 20, RADIUS = 1

export function makeModel(json: { classes: string[]; layers: { name: string; shape: number[]; offset: number }[]; parity: Model['parity'] }, buf: ArrayBuffer): Model {
  const all = new Float32Array(buf), w: Record<string, Tensor> = {}
  for (const l of json.layers) w[l.name] = { shape: l.shape, data: all.subarray(l.offset, l.offset + l.shape.reduce((a, b) => a * b, 1)) }
  return { classes: json.classes, w, parity: json.parity }
}

/** Ink points (any scale) -> 28x28 image: bbox-normalized, pixel = clamp(RADIUS + 0.5 - distance to ink). */
export function rasterize(pts: Pt[]): Float32Array {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y }
  const s = BOX / Math.max(x1 - x0, y1 - y0, 1e-6), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  const px = new Float32Array(pts.length), py = new Float32Array(pts.length)
  for (let i = 0; i < pts.length; i++) { px[i] = (pts[i][0] - cx) * s + SIZE / 2; py[i] = (pts[i][1] - cy) * s + SIZE / 2 }
  const out = new Float32Array(SIZE * SIZE)
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    let best = Infinity
    for (let i = 0; i < px.length; i++) { const dx = c + 0.5 - px[i], dy = r + 0.5 - py[i], d = dx * dx + dy * dy; if (d < best) best = d }
    out[r * SIZE + c] = Math.min(1, Math.max(0, RADIUS + 0.5 - Math.sqrt(best)))
  }
  return out
}

/** 3x3 conv (padding 1) + ReLU + 2x2 max-pool (floor). x is C x H x W. */
function convBlock(x: Float32Array, cin: number, h: number, w: number, k: Tensor, b: Tensor) {
  const cout = k.shape[0], y = new Float32Array(cout * h * w)
  for (let o = 0; o < cout; o++) {
    const yo = o * h * w
    y.fill(b.data[o], yo, yo + h * w)
    for (let i = 0; i < cin; i++) {
      const xi = i * h * w, ko = (o * cin + i) * 9
      for (let ky = 0; ky < 3; ky++) for (let kx = 0; kx < 3; kx++) {
        const kv = k.data[ko + ky * 3 + kx]
        if (kv === 0) continue
        const r0 = Math.max(0, 1 - ky), r1 = Math.min(h, h + 1 - ky), c0 = Math.max(0, 1 - kx), c1 = Math.min(w, w + 1 - kx)
        for (let r = r0; r < r1; r++) {
          const yr = yo + r * w, xr = xi + (r + ky - 1) * w + kx - 1
          for (let c = c0; c < c1; c++) y[yr + c] += kv * x[xr + c]
        }
      }
    }
  }
  const ph = h >> 1, pw = w >> 1, p = new Float32Array(cout * ph * pw)
  for (let o = 0; o < cout; o++) for (let r = 0; r < ph; r++) for (let c = 0; c < pw; c++) {
    const a = o * h * w + r * 2 * w + c * 2
    p[(o * ph + r) * pw + c] = Math.max(0, y[a], y[a + 1], y[a + w], y[a + w + 1])
  }
  return { data: p, c: cout, h: ph, w: pw }
}

function linear(x: Float32Array, k: Tensor, b: Tensor, relu: boolean) {
  const [n, m] = k.shape, y = new Float32Array(n)
  for (let o = 0; o < n; o++) {
    let s = b.data[o]
    for (let i = 0; i < m; i++) s += k.data[o * m + i] * x[i]
    y[o] = relu && s < 0 ? 0 : s
  }
  return y
}

export function forward(m: Model, input: Float32Array): Float32Array {
  let t = convBlock(input, 1, SIZE, SIZE, m.w['c1.weight'], m.w['c1.bias'])
  t = convBlock(t.data, t.c, t.h, t.w, m.w['c2.weight'], m.w['c2.bias'])
  t = convBlock(t.data, t.c, t.h, t.w, m.w['c3.weight'], m.w['c3.bias'])
  return linear(linear(t.data, m.w['f1.weight'], m.w['f1.bias'], true), m.w['f2.weight'], m.w['f2.bias'], false)
}

/** Probability of each candidate glyph, softmax restricted to the candidates. Best first. */
export function classifyPoints(m: Model, pts: Pt[], candidates: string[]) {
  const logits = forward(m, rasterize(pts))
  const ls = candidates.map((g) => logits[m.classes.indexOf(g)])
  const mx = Math.max(...ls), es = ls.map((l) => Math.exp(l - mx)), sum = es.reduce((a, b) => a + b, 0)
  return candidates.map((glyph, i) => ({ glyph, p: es[i] / sum })).sort((a, b) => b.p - a.p)
}
