import type { CSSProperties } from 'react'
import type { Kind, Region } from './journey.ts'
import { moji } from './theme.ts'

/** Moving scenery laid over a region of the map: water, snow, falling leaves, stars. */
const rand = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v) }

interface Bits { n: number; cls: string; pic?: string }
/** How many drifting bits a kind of place gets, and what they look like. */
const BITS: Partial<Record<Kind, Bits>> = {
  snow: { n: 30, cls: 'flake' },
  space: { n: 32, cls: 'twinkle' },
  fairytale: { n: 18, cls: 'twinkle' },
  forest: { n: 9, cls: 'leaf', pic: '1F343' },
  jungle: { n: 9, cls: 'leaf', pic: '1F343' },
  orchard: { n: 6, cls: 'leaf', pic: '1F343' },
  meadow: { n: 5, cls: 'flutter', pic: '1F98B' },
  savannah: { n: 4, cls: 'cloud', pic: '2601' },
  farm: { n: 4, cls: 'cloud', pic: '2601' },
  town: { n: 4, cls: 'cloud', pic: '2601' },
  sky: { n: 7, cls: 'cloud', pic: '2601' },
  sweets: { n: 6, cls: 'rise', pic: '1F388' },
  playroom: { n: 6, cls: 'rise', pic: '1F388' },
  music: { n: 6, cls: 'rise', pic: '2764' },
}
const STARS: Bits = { n: 24, cls: 'twinkle' }

function bits(b: Bits, seed: number) {
  return Array.from({ length: b.n }, (_, i) => {
    const a = rand(seed + i + 1), y = rand(seed + i + 51), c = rand(seed + i + 97)
    const style = { left: `${a * 100}%`, top: `${y * 100}%`, '--d': `${-c * 14}s`, '--t': `${7 + c * 8}s`, '--s': 0.6 + y * 0.9 } as CSSProperties
    return b.pic
      ? <img key={`${b.cls}${i}`} className={b.cls} src={moji(b.pic)} alt="" draggable={false} style={style} />
      : <i key={`${b.cls}${i}`} className={b.cls} style={style} />
  })
}

export function Ambient({ region }: { region: Region }) {
  const own = BITS[region.kind]
  return (
    <>
      {region.kind === 'sea' && <><div className="waves w1" /><div className="waves w2" /></>}
      {own && bits(own, region.index * 200)}
      {region.variant === 'night' && own?.cls !== 'twinkle' && bits(STARS, region.index * 200 + 100)}
    </>
  )
}
