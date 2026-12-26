import { motion } from 'motion/react'

/** The wrapped present at the end of a path. */
export function Gift({ open = false, className, onTap }: { open?: boolean; className?: string; onTap?: () => void }) {
  return (
    <motion.svg className={className} viewBox="0 0 100 100" onPointerDown={onTap} style={{ overflow: 'visible' }}>
      <rect x="14" y="44" width="72" height="46" rx="6" fill="var(--primary)" />
      <rect x="43" y="44" width="14" height="46" fill="rgb(255 255 255 / .7)" />
      <motion.g animate={open ? { y: -46, rotate: -28, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: 'easeOut' }} style={{ transformOrigin: '50px 40px' }}>
        <ellipse cx="37" cy="23" rx="13" ry="9" fill="#FFC94D" transform="rotate(-20 37 23)" />
        <ellipse cx="63" cy="23" rx="13" ry="9" fill="#FFC94D" transform="rotate(20 63 23)" />
        <rect x="8" y="30" width="84" height="18" rx="5" fill="color-mix(in oklab, var(--primary) 82%, #000)" />
        <rect x="43" y="30" width="14" height="18" fill="rgb(255 255 255 / .7)" />
        <circle cx="50" cy="27" r="6" fill="#FFB020" />
      </motion.g>
    </motion.svg>
  )
}
