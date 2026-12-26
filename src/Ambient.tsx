import type { CSSProperties } from 'react'
import { SPANS } from './journey.ts'
import type { Kind } from './journey.ts'
import { moji } from './theme.ts'

/** Moving scenery laid over each region of the map: water, snow, falling leaves, stars. */
const rand = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v) }

/** How many drifting bits a region gets, and what they look like. */
const BITS: Partial<Record<Kind, { n: number; cls: string; pic?: string }>> = {
  snow: { n: 44, cls: 'flake' },
  space: { n: 46, cls: 'twinkle' },
  forest: { n: 12, cls: 'leaf', pic: '1F343' },
  meadow: { n: 6, cls: 'flutter', pic: '1F98B' },
  savannah: { n: 5, cls: 'cloud', pic: '2601' },
  farm: { n: 5, cls: 'cloud', pic: '2601' },
  town: { n: 6, cls: 'cloud', pic: '2601' },
}

export function Ambient() {
  return (
    <>
      {SPANS.map((s, r) => {
        const bits = BITS[s.kind]
        return (
          <div key={r} className={`amb amb-${s.kind}`} style={{ left: `${s.from}cqw`, width: `${s.to - s.from}cqw` }}>
            {s.kind === 'sea' && <><div className="waves w1" /><div className="waves w2" /></>}
            {bits && Array.from({ length: bits.n }, (_, i) => {
              const a = rand(r * 100 + i + 1), b = rand(r * 100 + i + 51), c = rand(r * 100 + i + 97)
              const style = { left: `${a * 100}%`, top: `${b * 100}%`, '--d': `${-c * 14}s`, '--t': `${7 + c * 8}s`, '--s': 0.6 + b * 0.9 } as CSSProperties
              return bits.pic
                ? <img key={i} className={bits.cls} src={moji(bits.pic)} alt="" draggable={false} style={style} />
                : <i key={i} className={bits.cls} style={style} />
            })}
          </div>
        )
      })}
    </>
  )
}
