/** The trip the dog makes: one step per round, one landmark per finished path. */
export const STEPS = 6

interface Region { bg: string; road: string; decor: string[]; marks: string[] }

/** Left to right along the map. Each mark is a landmark she reaches; decor is scenery beside the road. */
const REGIONS: Region[] = [
  // meadow
  { bg: '#DDF3C4', road: '#B9DB97', decor: ['1F340', '1F33C', '1F333'], marks: ['1F33C', '1F41D', '1F98B', '1F41E', '1F430', '1F40C', '1F33B', '1F994'] },
  // farm
  { bg: '#FFEFB8', road: '#EDD68A', decor: ['1F33D', '1F955', '1F333'], marks: ['1F42E', '1F437', '1F434', '1F411', '1F410', '1F413', '1F424', '1F69C'] },
  // forest
  { bg: '#C7E3BC', road: '#9FC993', decor: ['1F333', '1F343', '1F333'], marks: ['1F43B', '1F98A', '1F43A', '1F989', '1F43F', '1F98C', '1F344', '26FA'] },
  // sea
  { bg: '#C4E9FF', road: '#93CDEF', decor: ['2601', '1F41F', '2601'], marks: ['1F41F', '1F42C', '1F433', '1F419', '1F980', '1F422', '26F5', '1F6A2'] },
  // savannah
  { bg: '#FBE0A8', road: '#E7C27C', decor: ['1F335', '1F333', '1F335'], marks: ['1F981', '1F418', '1F992', '1F993', '1F435', '1F42F', '1F40A', '1F98F', '1F99A'] },
  // snow
  { bg: '#E8F3FF', road: '#C3DAF3', decor: ['2744', '2601', '2744'], marks: ['1F427', '26C4', '2744', '1F3F0'] },
  // town
  { bg: '#FFE0EA', road: '#F3B9CB', decor: ['1F333', '2601', '1F33C'], marks: ['1F3E0', '1F68C', '1F697', '1F682', '1F6B2', '1F381', '1F382', '1F366', '1F388'] },
  // space
  { bg: '#3B3470', road: '#6A62A8', decor: ['2B50', '2B50', '1F319'], marks: ['1F680', '2B50', '1F319', '1F31E', '1F916', '1F409', '1F984', '1F308', '1F451'] },
]

export interface Leg { pic: string; region: number }
export const LEGS: Leg[] = REGIONS.flatMap((r, region) => r.marks.map((pic) => ({ pic, region })))
export const TOTAL_LEGS = LEGS.length

/** The landmark the path being played leads to. */
export const nextMark = (legs: number) => LEGS[legs % TOTAL_LEGS].pic

// ── geometry, in cqw (hundredths of the stage width); the stage is 75 high ──
const X0 = 16, X_STEP = 6.5
/** Position of a step along the road; fractional steps are points in between. */
export const stepXY = (i: number): [number, number] => [X0 + i * X_STEP, 40 + 11 * Math.sin(i * 0.62)]
export const WORLD_W = stepXY(TOTAL_LEGS * STEPS)[0] + 34

/** Background bands, one per region, blending over a short stretch. */
export function worldBackground() {
  const BLEND = 10
  const stops: string[] = []
  let leg = 0
  REGIONS.forEach((r, i) => {
    const from = i === 0 ? 0 : stepXY(leg * STEPS)[0] + X_STEP * 3
    leg += r.marks.length
    const to = i === REGIONS.length - 1 ? WORLD_W : stepXY(leg * STEPS)[0] + X_STEP * 3
    stops.push(`${r.bg} ${from + (i ? BLEND / 2 : 0)}cqw`, `${r.bg} ${to - (i === REGIONS.length - 1 ? 0 : BLEND / 2)}cqw`)
  })
  return `linear-gradient(to right, ${stops.join(', ')})`
}

export const roadColor = (leg: number) => REGIONS[LEGS[Math.min(leg, TOTAL_LEGS - 1)].region].road

export interface Decor { pic: string; x: number; y: number; size: number }
/** Scenery beside the road: the same every time, so the map is a place she gets to know. */
export const DECOR: Decor[] = LEGS.flatMap((l, leg) => REGIONS[l.region].decor.map((pic, j) => {
  const h = Math.abs(Math.sin((leg * 3 + j + 1) * 12.9898) * 43758.5453) % 1
  const top = (leg + j) % 2 === 0
  return { pic, x: stepXY(leg * STEPS + 1 + j * 2)[0] + h * 3, y: top ? 5 + h * 8 : 61 + h * 6, size: 5.5 + h * 3 }
}))
