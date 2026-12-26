/** The trip the dog makes: one step per round, one landmark per finished path, and a road that never ends. */
export const STEPS = 6
/** Landmarks in a region; the last one is the region's emblem, and reaching it earns the passport stamp. */
export const REGION_LEGS = 6

export type Kind = 'meadow' | 'farm' | 'forest' | 'sea' | 'savannah' | 'snow' | 'town' | 'space'
  | 'orchard' | 'sweets' | 'music' | 'jungle' | 'fairytale' | 'playroom' | 'sky'
/** The same place comes back looking different: by day, at sunset, at night. */
export type Variant = 'day' | 'sunset' | 'night'
const VARIANTS: Variant[] = ['day', 'sunset', 'night']

interface Recipe { kind: Kind; bg: string; road: string; emblem: string; marks: string[]; decor: string[] }

/** What a kind of place is made of. The first trip goes through them in this order; later trips shuffle them. */
const RECIPES: Recipe[] = [
  { kind: 'meadow', bg: '#DDF3C4', road: '#B9DB97', emblem: '1F33B', decor: ['1F340', '1F33C', '1F333'], marks: ['1F33C', '1F41D', '1F98B', '1F41E', '1F430', '1F40C', '1F994', '1F41C'] },
  { kind: 'farm', bg: '#FFEFB8', road: '#EDD68A', emblem: '1F69C', decor: ['1F33D', '1F955', '1F333'], marks: ['1F42E', '1F437', '1F434', '1F411', '1F410', '1F413', '1F424', '1F986'] },
  { kind: 'forest', bg: '#C7E3BC', road: '#9FC993', emblem: '26FA', decor: ['1F333', '1F343', '1F333'], marks: ['1F43B', '1F98A', '1F43A', '1F989', '1F43F', '1F98C', '1F344', '1F426'] },
  { kind: 'sea', bg: '#C4E9FF', road: '#93CDEF', emblem: '1F6A2', decor: ['2601', '1F41F', '2601'], marks: ['1F41F', '1F42C', '1F433', '1F419', '1F980', '1F422', '26F5', '1F9A2'] },
  { kind: 'orchard', bg: '#E9F6B4', road: '#C7DE84', emblem: '1F34E', decor: ['1F333', '1F33C', '1F333'], marks: ['1F350', '1F352', '1F353', '1F347', '1F349', '1F34B', '1F34C', '1F345'] },
  { kind: 'savannah', bg: '#FBE0A8', road: '#E7C27C', emblem: '1F981', decor: ['1F335', '1F333', '1F335'], marks: ['1F418', '1F992', '1F993', '1F435', '1F42F', '1F40A', '1F98F', '1F99A', '1F42A'] },
  { kind: 'playroom', bg: '#FFE4CC', road: '#F2C29C', emblem: '1F9F8', decor: ['2764', '2B50', '1F388'], marks: ['26BD', '1F4D6', '270F', '2702', '1F392', '1F6CF', '1FA91', '1F45F'] },
  { kind: 'snow', bg: '#E8F3FF', road: '#C3DAF3', emblem: '26C4', decor: ['2744', '2601', '2744'], marks: ['1F427', '1F9E6', '1F9E2', '1F56F', '1F381', '2744'] },
  { kind: 'sweets', bg: '#FFDCEB', road: '#F5B3CE', emblem: '1F382', decor: ['1F36D', '2764', '1F388'], marks: ['1F366', '1F369', '1F36D', '1F36F', '1F355', '1F354', '1F35E', '1F9C0', '1F9C3'] },
  { kind: 'jungle', bg: '#BFEBD0', road: '#8FD0AB', emblem: '1F995', decor: ['1F333', '1F343', '1F340'], marks: ['1F40D', '1F438', '1F428', '1F43C', '1F998', '1F577', '1F985'] },
  { kind: 'town', bg: '#F6E3D4', road: '#DDBFA6', emblem: '1F3E0', decor: ['1F333', '2601', '1F33C'], marks: ['1F68C', '1F697', '1F682', '1F6B2', '1F4FA', '1F6AA', '1F4A1', '23F0'] },
  { kind: 'music', bg: '#FFF2C4', road: '#EBD489', emblem: '1F3B8', decor: ['2B50', '2764', '1F388'], marks: ['1F3B9', '1F3BA', '1F941', '1F514', '1F3A8', '1F3A9'] },
  { kind: 'sky', bg: '#CFEFFF', road: '#A5D6F2', emblem: '2708', decor: ['2601', '2601', '2601'], marks: ['1F681', '1F426', '1F388', '2602', '1F308', '1F31E'] },
  { kind: 'fairytale', bg: '#E8DEFF', road: '#C6B4F0', emblem: '1F3F0', decor: ['2B50', '1F33C', '2601'], marks: ['1F409', '1F984', '1F451', '1F48D', '1F511', '1F457', '1F48E'] },
  { kind: 'space', bg: '#3B3470', road: '#6A62A8', emblem: '1F680', decor: ['2B50', '2B50', '1F319'], marks: ['2B50', '1F319', '1F916', '1F47B', '1F48E', '1F525'] },
]

/** Small seeded generator, so the world is the same every time it is drawn. */
function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function shuffled<T>(xs: T[], seed: number): T[] {
  const r = rng(seed), out = [...xs]
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}

const orders: number[][] = []
/** Which recipes the n-th trip through them uses, in order: never the same place twice in a row. */
function order(trip: number): number[] {
  for (let t = orders.length; t <= trip; t++) {
    let o = RECIPES.map((_, i) => i)
    if (t > 0) {
      o = shuffled(o, t)
      const prev = orders[t - 1]
      if (o[0] === prev[prev.length - 1]) o.push(o.shift()!)
    }
    orders.push(o)
  }
  return orders[trip]
}

const tint = (c: string, v: Variant) =>
  v === 'day' ? c : v === 'sunset' ? `color-mix(in oklab, ${c} 70%, #FF8F5A)` : `color-mix(in oklab, ${c} 36%, #26245A)`

// ── geometry, in cqw (hundredths of the stage width); the stage is 75 high ──
const X0 = 16, X_STEP = 6.5
const REGION_W = REGION_LEGS * STEPS * X_STEP
/** A region starts a little past the previous region's emblem. */
const EDGE = X_STEP * 3
/** Position of a step along the road; fractional steps are points in between. */
export const stepXY = (i: number): [number, number] => [X0 + i * X_STEP, 40 + 11 * Math.sin(i * 0.62)]
/** The step nearest a point on the map, given its distance from the map's left edge in cqw. */
export const stepAtX = (x: number) => Math.round((x - X0) / X_STEP)

export interface Region {
  index: number; kind: Kind; variant: Variant; bg: string; road: string
  emblem: string
  /** The landmarks along it, the emblem last. */
  marks: string[]
  decor: string[]
  from: number; to: number
}
const regions: Region[] = []
/** The n-th region along the road. There is always a next one. */
export function region(n: number): Region {
  for (let i = regions.length; i <= n; i++) {
    const trip = Math.floor(i / RECIPES.length)
    const r = RECIPES[order(trip)[i % RECIPES.length]]
    const variant = VARIANTS[trip % VARIANTS.length]
    regions.push({
      index: i, kind: r.kind, variant, bg: tint(r.bg, variant), road: tint(r.road, variant), emblem: r.emblem,
      marks: [...shuffled(r.marks, i + 1).slice(0, REGION_LEGS - 1), r.emblem], decor: r.decor,
      from: i === 0 ? 0 : X0 + i * REGION_W + EDGE, to: X0 + (i + 1) * REGION_W + EDGE,
    })
  }
  return regions[n]
}
export const regionOfLeg = (leg: number) => Math.floor(leg / REGION_LEGS)
export const regionAtX = (x: number) => Math.max(0, Math.floor((x - X0 - EDGE) / REGION_W))
/** The landmark at the end of a leg; `nextMark(legs)` is the one the path being played leads to. */
export const nextMark = (leg: number) => region(regionOfLeg(leg)).marks[leg % REGION_LEGS]

export interface Decor { pic: string; x: number; y: number; size: number }
/** Scenery beside one leg of the road: the same every time, so the map is a place she gets to know. */
export function decorOfLeg(leg: number): Decor[] {
  return region(regionOfLeg(leg)).decor.map((pic, j) => {
    const h = Math.abs(Math.sin((leg * 3 + j + 1) * 12.9898) * 43758.5453) % 1
    const top = (leg + j) % 2 === 0
    return { pic, x: stepXY(leg * STEPS + 1 + j * 2)[0] + h * 3, y: top ? 5 + h * 8 : 61 + h * 6, size: 5.5 + h * 3 }
  })
}
