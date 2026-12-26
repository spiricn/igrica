import { useEffect } from 'react'
import { Stage } from './Stage.tsx'
import { setSound } from './sfx.ts'
import { DEFAULT_CFG, themeVars } from './theme.ts'

export default function App() {
  useEffect(() => { setSound(DEFAULT_CFG.sound) }, [])
  // On a tablet whose browser can't install the game as an app, the first tap takes the whole screen instead,
  // and so does any later tap after she has swiped her way out of it.
  useEffect(() => {
    const installed = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches
    if (installed || !matchMedia('(pointer: coarse)').matches) return
    const fill = () => {
      const root = document.documentElement
      if (document.fullscreenElement || !root.requestFullscreen) return
      root.requestFullscreen({ navigationUI: 'hide' })
        .then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
        .catch(() => { /* the browser said no: the game still plays in its tab */ })
    }
    // a touch only counts as the user's go-ahead once the finger lifts
    document.addEventListener('pointerup', fill)
    return () => document.removeEventListener('pointerup', fill)
  }, [])
  return (
    <main className="game" style={themeVars(DEFAULT_CFG)}>
      <Stage cfg={DEFAULT_CFG} />
    </main>
  )
}
