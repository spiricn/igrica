import { useEffect } from 'react'
import { Stage } from './Stage.tsx'
import { setSound } from './sfx.ts'
import { DEFAULT_CFG, themeVars } from './theme.ts'

export default function App() {
  useEffect(() => { setSound(DEFAULT_CFG.sound) }, [])
  return (
    <main className="game" style={themeVars(DEFAULT_CFG)}>
      <Stage cfg={DEFAULT_CFG} />
    </main>
  )
}
