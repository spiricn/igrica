import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { REGION_LEGS, region, regionOfLeg } from './journey.ts'
import type { Region } from './journey.ts'
import { moji } from './theme.ts'

const tilt = (n: number) => ((Math.sin((n + 1) * 12.9898) * 43758.5453) % 1) * 9

/** The stamp a finished region leaves in the passport. */
export function Stamp({ of, faint = false }: { of: Region; faint?: boolean }) {
  return (
    <div className="stamp" data-faint={faint} style={{ background: of.bg, borderColor: of.road, rotate: `${tilt(of.index)}deg` }}>
      <img src={moji(of.emblem)} alt="" draggable={false} />
    </div>
  )
}

/** Every region she has walked through, oldest first, then the one she is in with how far along it she is. */
export function Passport({ legs, onClose }: { legs: number; onClose: () => void }) {
  const done = regionOfLeg(legs)
  const page = useRef<HTMLDivElement>(null)
  // open at the newest stamps
  useEffect(() => { if (page.current) page.current.scrollTop = page.current.scrollHeight }, [])
  return (
    <motion.div ref={page} className="passport" initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 24 }}>
      <motion.button className="pbtn back" whileTap={{ scale: 0.85 }} onPointerDown={onClose} aria-label="back">
        <svg viewBox="0 0 100 100"><path d="M58 26 L34 50 L58 74" /></svg>
      </motion.button>
      <div className="stamps">
        {Array.from({ length: done }, (_, r) => (
          <motion.div key={r} initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 16, delay: Math.max(0, r - done + 18) * 0.03 }}>
            <Stamp of={region(r)} />
          </motion.div>
        ))}
        <div className="stamp-next">
          <Stamp of={region(done)} faint />
          <div className="pips">{Array.from({ length: REGION_LEGS }, (_, i) => <i key={i} data-on={i < legs % REGION_LEGS} />)}</div>
        </div>
      </div>
    </motion.div>
  )
}
