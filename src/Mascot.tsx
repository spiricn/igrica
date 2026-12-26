import { motion } from 'motion/react'
import type { TargetAndTransition } from 'motion/react'

export type MascotState = 'idle' | 'listening' | 'correct' | 'wrong' | 'celebrate' | 'sleep'
export const MASCOT_STATES: MascotState[] = ['idle', 'listening', 'correct', 'wrong', 'celebrate', 'sleep']

const body: Record<MascotState, TargetAndTransition> = {
  idle: { y: [0, -5, 0], rotate: 0, scale: 1, transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' } },
  listening: { y: 0, rotate: 9, scale: 1.03, transition: { type: 'spring', stiffness: 200, damping: 10 } },
  correct: { y: [0, -34, 0, -12, 0], rotate: 0, scale: [1, 1.08, 1], transition: { duration: 0.7 } },
  wrong: { y: 0, rotate: [0, -7, 7, -5, 5, 0], scale: 1, transition: { duration: 0.6 } },
  celebrate: { y: [0, -42, 0], rotate: [0, -12, 12, 0], scale: 1, transition: { duration: 0.75, repeat: Infinity } },
  sleep: { y: 0, rotate: -6, scale: [1, 1.035, 1], transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } },
}

const mouth: Record<MascotState, string> = {
  idle: 'M82 138 Q100 152 118 138',
  listening: 'M92 140 Q100 150 108 140 Q100 134 92 140',
  correct: 'M78 132 Q100 168 122 132 Z',
  wrong: 'M86 144 Q93 138 100 144 Q107 150 114 144',
  celebrate: 'M74 130 Q100 176 126 130 Z',
  sleep: 'M92 142 Q100 147 108 142',
}

/** Placeholder until a real .riv exists. Same five states the Rive file will expose. */
export function Mascot({ state, onTap }: { state: MascotState; onTap?: () => void }) {
  const big = state === 'listening'
  const happy = state === 'correct' || state === 'celebrate'
  return (
    <motion.svg className="mascot" viewBox="0 0 200 200" animate={body[state]} whileTap={{ scale: 0.92 }} onPointerDown={onTap}>
      <ellipse cx="100" cy="188" rx="52" ry="7" fill="rgb(0 0 0 / .12)" />
      <circle cx="48" cy="58" r="22" fill="var(--mascot)" />
      <circle cx="152" cy="58" r="22" fill="var(--mascot)" />
      <circle cx="48" cy="58" r="11" fill="rgb(255 255 255 / .45)" />
      <circle cx="152" cy="58" r="11" fill="rgb(255 255 255 / .45)" />
      <ellipse cx="100" cy="116" rx="74" ry="68" fill="var(--mascot)" />
      <ellipse cx="100" cy="140" rx="46" ry="36" fill="rgb(255 255 255 / .55)" />
      <circle cx="56" cy="128" r="10" fill="rgb(255 120 150 / .55)" />
      <circle cx="144" cy="128" r="10" fill="rgb(255 120 150 / .55)" />
      {state === 'sleep' ? (
        <>
          <g fill="none" stroke="#2b2140" strokeWidth="6" strokeLinecap="round">
            <path d="M64 100 Q74 110 84 100" />
            <path d="M116 100 Q126 110 136 100" />
          </g>
          {[0, 1, 2].map((i) => (
            <motion.text key={i} x={150 + i * 14} y={50 - i * 16} fontSize={18 + i * 7} fontWeight="900" fill="var(--ink)"
              animate={{ opacity: [0, 0.6, 0], y: [50 - i * 16, 40 - i * 16] }}
              transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.5 }}>z</motion.text>
          ))}
        </>
      ) : happy ? (
        <g fill="none" stroke="#2b2140" strokeWidth="6" strokeLinecap="round">
          <path d="M64 104 Q74 92 84 104" />
          <path d="M116 104 Q126 92 136 104" />
        </g>
      ) : (
        <motion.g
          animate={{ scaleY: [1, 1, 0.1, 1] }}
          transition={{ duration: 3.4, times: [0, 0.92, 0.96, 1], repeat: Infinity }}
          style={{ transformOrigin: '100px 102px' }}
        >
          <circle cx="74" cy="102" r={big ? 13 : 10} fill="#2b2140" />
          <circle cx="126" cy="102" r={big ? 13 : 10} fill="#2b2140" />
          <circle cx="78" cy="98" r="3.5" fill="#fff" />
          <circle cx="130" cy="98" r="3.5" fill="#fff" />
        </motion.g>
      )}
      <motion.path
        d={mouth[state]}
        fill={happy ? '#7a2e4d' : 'none'}
        stroke="#2b2140" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
      />
    </motion.svg>
  )
}
