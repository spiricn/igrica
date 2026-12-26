import { useEffect } from 'react'
import { BossLab } from './Boss.tsx'
import { Stage } from './Stage.tsx'
import { music } from './music.ts'
import { setSound } from './sfx.ts'
import { DEFAULT_CFG, themeVars } from './theme.ts'

const BOSS_LAB = new URLSearchParams(location.search).has('boss')

export default function App() {
  useEffect(() => { setSound(DEFAULT_CFG.sound) }, [])
  // Background music: starts with the first tap (a browser plays nothing before one) and rests while the game is out of sight.
  useEffect(() => {
    const play = () => { if (!document.hidden) music.start() }
    const rest = () => { if (document.hidden) music.stop(); else play() }
    document.addEventListener('pointerdown', play)
    document.addEventListener('visibilitychange', rest)
    return () => { document.removeEventListener('pointerdown', play); document.removeEventListener('visibilitychange', rest); music.stop() }
  }, [])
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
      {/* ?boss opens the boss-fight prototype in place of the game */}
      {BOSS_LAB ? <BossLab cfg={DEFAULT_CFG} /> : <Stage cfg={DEFAULT_CFG} />}
    </main>
  )
}
