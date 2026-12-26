import { useEffect } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { motion, useAnimate } from 'motion/react'

export type TileState = 'idle' | 'correct' | 'locked'

interface Props {
  glyph: string
  color: string
  state?: TileState
  wiggle?: number
  delay?: number
  onTap?: (el: HTMLElement) => void
}

export function Tile({ glyph, color, state = 'idle', wiggle = 0, delay = 0, onTap }: Props) {
  const [scope, animate] = useAnimate<HTMLButtonElement>()

  useEffect(() => {
    if (wiggle) void animate(scope.current, { x: [0, -14, 14, -9, 9, 0], rotate: [0, -5, 5, -3, 3, 0] }, { duration: 0.5 })
  }, [wiggle, animate, scope])

  useEffect(() => {
    if (state === 'correct') void animate(scope.current, { scale: [1, 1.22, 0.96, 1.06, 1] }, { duration: 0.6 })
  }, [state, animate, scope])

  return (
    <motion.button
      ref={scope}
      className="tile"
      data-state={state}
      style={{ '--tile': color } as CSSProperties}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileTap={state === 'locked' ? undefined : { scaleX: 1.06, scaleY: 0.88, y: 6 }}
      transition={{ type: 'spring', stiffness: 520, damping: 16, delay }}
      onPointerDown={(e: PointerEvent<HTMLButtonElement>) => onTap?.(e.currentTarget)}
    >
      <span className="face">{glyph}</span>
    </motion.button>
  )
}
