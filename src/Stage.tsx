import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import confetti from 'canvas-confetti'
import { motion } from 'motion/react'
import { Mascot } from './Mascot.tsx'
import type { MascotState } from './Mascot.tsx'
import { Tile } from './Tile.tsx'
import type { TileState } from './Tile.tsx'
import { sfx } from './sfx.ts'
import { DrawPad } from './DrawPad.tsx'
import { judge as judgeInk } from './recognizer/index.ts'
import type { Pt } from './recognizer/index.ts'
import { Gift } from './Gift.tsx'
import { Dog } from './Dog.tsx'
import { KEY, fresh, load, persist, weight } from './store.ts'
import type { Save } from './store.ts'
import { LETTERS, NUMERALS, PALETTES, STICKERS, WORDS, moji } from './theme.ts'
import type { Cfg } from './theme.ts'

type Mode = 'word' | 'add' | 'sub'
type Screen = 'start' | 'play' | 'gift' | 'album'
const MODES: Mode[] = ['word', 'add', 'sub']
const STONES = 6
const BEAR_TAPS = 3
const BEAR_TAP_WINDOW_MS = 2000
const FIRST_WORD_LEN = 4
const WORDS_PER_EXTRA_LETTER = 4
interface RoundT {
  key: number
  mode: Mode
  /** A numeral, or for a word round the whole word, written one letter at a time. */
  answer: string
  pic: string
  a: number
  b: number
}

const rnd = (n: number) => Math.floor(Math.random() * n)
const pick = <T,>(xs: T[]) => xs[rnd(xs.length)]
const shuffle = <T,>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1])
function pickW<T>(xs: T[], w: (x: T) => number) {
  const ws = xs.map(w)
  let r = Math.random() * ws.reduce((p, q) => p + q, 0)
  for (let i = 0; i < xs.length; i++) if ((r -= ws[i]) < 0) return xs[i]
  return xs[xs.length - 1]
}

const MAX_SUM = 10
const SUMS = Array.from({ length: MAX_SUM - 1 }, (_, i) => i + 1).flatMap((a) => Array.from({ length: MAX_SUM - a }, (_, i) => [a, i + 1] as const))
/** Take-aways from numbers up to ten; the answer can be zero. */
const DIFFS = Array.from({ length: MAX_SUM }, (_, i) => i + 1).flatMap((a) => Array.from({ length: a }, (_, i) => [a, i + 1] as const))
const statKey = (r: RoundT) => (r.mode === 'add' ? `add:${r.a}+${r.b}` : r.mode === 'sub' ? `sub:${r.a}-${r.b}` : `word:${r.answer}`)

/** Questions she has missed are weighted up; the one just asked is never repeated back to back. */
function makeRound(mode: Mode, key: number, stats: Save['stats'], prev?: RoundT): RoundT {
  const base = { key, mode, pic: '', a: 0, b: 0 }
  const last = prev?.mode === mode ? statKey(prev) : ''
  if (mode === 'word') {
    // Short words first; each few words she has got right lets a longer length in.
    const known = WORDS.filter((w) => (stats[`word:${w.word}`]?.ok ?? 0) > 0).length
    const maxLen = FIRST_WORD_LEN + Math.floor(known / WORDS_PER_EXTRA_LETTER)
    const pool = WORDS.filter((w) => w.word.length <= maxLen && `word:${w.word}` !== last)
    const w = pickW(pool, (x) => weight(stats[`word:${x.word}`]))
    return { ...base, pic: w.pic, answer: w.word }
  }
  if (mode === 'sub') {
    const [a, b] = pickW(DIFFS.filter(([x, y]) => `sub:${x}-${y}` !== last), ([x, y]) => weight(stats[`sub:${x}-${y}`]))
    return { ...base, a, b, answer: String(a - b) }
  }
  const [a, b] = pickW(SUMS.filter(([x, y]) => `add:${x}+${y}` !== last), ([x, y]) => weight(stats[`add:${x}+${y}`]))
  return { ...base, a, b, answer: String(a + b) }
}

export function Stage({ cfg }: { cfg: Cfg }) {
  const palette = PALETTES.find((p) => p.id === cfg.palette) ?? PALETTES[0]
  const [screen, setScreen] = useState<Screen>('start')
  const [save, setSave] = useState<Save>(load)
  const saveRef = useRef(save)
  const commit = (s: Save) => { saveRef.current = s; setSave(s); persist(s) }
  const [round, setRound] = useState<RoundT>(() => makeRound('word', 0, {}))
  /** Past the daily goal: paths still play, but end without a present. */
  const [free, setFree] = useState(false)
  const [gift, setGift] = useState('')
  const [opened, setOpened] = useState(false)
  const order = useRef<Mode[]>(MODES)
  const missed = useRef(false)
  const [done, setDone] = useState(0)
  const [locked, setLocked] = useState(true)
  const [solved, setSolved] = useState(false)
  /** Word rounds: how many letters of the word are written so far. */
  const [pos, setPos] = useState(0)
  const [wiggles, setWiggles] = useState<Record<string, number>>({})
  const [padWiggle, setPadWiggle] = useState(0)
  const [mascot, setMascot] = useState<MascotState>('idle')
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)) }
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => clearTimers, [])
  // A tablet left on overnight: coming back to it starts a new day.
  useEffect(() => {
    const roll = () => { const s = fresh(saveRef.current); if (s !== saveRef.current) commit(s) }
    // Another tab of the game saved: adopt it rather than overwrite it with a stale copy.
    const sync = (e: StorageEvent) => { if (e.key === KEY) { const s = load(); saveRef.current = s; setSave(s) } }
    document.addEventListener('visibilitychange', roll)
    window.addEventListener('storage', sync)
    return () => { document.removeEventListener('visibilitychange', roll); window.removeEventListener('storage', sync) }
  }, [])

  const next = (n: number) => {
    setRound((prev) => makeRound(order.current[n % order.current.length], Date.now(), saveRef.current.stats, n ? prev : undefined))
    setSolved(false); setPos(0); setWiggles({}); setPadWiggle(0); setLocked(true); setMascot('idle')
    missed.current = false
  }

  // Round start: input stays locked until the scene has (roughly) finished arriving.
  useEffect(() => {
    if (screen !== 'play') return
    const t = window.setTimeout(() => { setLocked(false); setMascot('listening') }, 600)
    return () => clearTimeout(t)
  }, [round, screen])

  const burst = (el: Element, count: number) => {
    const r = el.getBoundingClientRect()
    void confetti({
      particleCount: count, spread: 75, startVelocity: 38, scalar: 1.2,
      origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight },
      colors: [...palette.tiles, palette.primary],
    })
  }

  // No hints: a wrong answer wiggles and she tries again.
  const judge = (ok: boolean, el: HTMLElement) => {
    if (!ok) {
      missed.current = true
      setMascot('wrong'); later(() => setMascot((m) => (m === 'wrong' ? 'listening' : m)), 700)
      return
    }
    if (round.mode === 'word' && pos + 1 < letters.length) {
      // letter accepted: it drops into its slot and the pad clears for the next one
      sfx.pop(); setPos(pos + 1); setPadWiggle(0); setMascot('listening')
      return
    }
    sfx.correct(); burst(el, 45)
    setSolved(true); setMascot('correct')
    const n = done + 1
    setDone(n)
    const k = statKey(round), st = saveRef.current.stats[k] ?? { ok: 0, miss: 0 }
    commit({ ...saveRef.current, stats: { ...saveRef.current.stats, [k]: missed.current ? { ...st, miss: st.miss + 1 } : { ...st, ok: st.ok + 1 } } })
    later(() => {
      if (n < STONES) return next(n)
      if (free) { setScreen('start'); return }
      // The sticker is saved now, so closing the app before opening the present doesn't lose it.
      const s = fresh(saveRef.current)
      const fresh1 = STICKERS.filter((x) => !s.stickers.includes(x))
      const sticker = pick(fresh1.length ? fresh1 : STICKERS)
      commit({ ...s, today: [...s.today, sticker], stickers: fresh1.length ? [...s.stickers, sticker] : s.stickers })
      setGift(sticker); setOpened(false); setMascot('celebrate'); setScreen('gift')
    }, 1500)
  }

  const candidates = round.mode === 'word' ? LETTERS : NUMERALS
  const letters = [...round.answer]
  /** What she has to write right now: the next letter of the word, or the number. */
  const expected = round.mode === 'word' ? letters[pos] : round.answer

  const key = (opt: string, el: HTMLElement) => {
    if (locked || solved) return
    sfx.tap()
    if (opt !== expected) setWiggles((w) => ({ ...w, [opt]: (w[opt] ?? 0) + 1 }))
    judge(opt === expected, el)
  }

  const ink = async (strokes: Pt[][], el: HTMLElement, final: boolean) => {
    if (locked || solved) return
    const { ok } = await judgeInk('model', strokes, candidates, expected, cfg.match)
    if (!ok && !final) return
    if (!ok) setPadWiggle((w) => w + 1)
    judge(ok, el)
  }

  const goalMet = save.today.length >= cfg.dailyGoal
  const start = () => {
    clearTimers(); sfx.pop()
    const s = fresh(saveRef.current)
    if (s !== saveRef.current) commit(s)
    setFree(s.today.length >= cfg.dailyGoal)
    order.current = shuffle([...MODES, ...MODES])
    setDone(0); setScreen('play'); next(0)
  }

  // Tapping the bear a few times in quick succession calls the dog in.
  const [poke, setPoke] = useState(0)
  const bearTaps = useRef<number[]>([])
  const tapBear = () => {
    const now = Date.now()
    bearTaps.current = [...bearTaps.current.filter((t) => now - t < BEAR_TAP_WINDOW_MS), now]
    sfx.tap()
    if (bearTaps.current.length >= BEAR_TAPS) { bearTaps.current = []; setPoke((n) => n + 1) }
  }

  const stageRef = useRef<HTMLDivElement>(null)
  const openGift = () => {
    if (opened) return
    setOpened(true); sfx.correct()
    if (stageRef.current) burst(stageRef.current, 160)
  }
  /** After a present: straight into the next path, until the day's goal is met. */
  const afterGift = () => { if (goalMet) { sfx.pop(); setScreen('start') } else start() }

  const tileState = (o: string): TileState => (solved && o === expected ? 'correct' : locked ? 'locked' : 'idle')
  const tileColor = (i: number) => (cfg.tileColors === 'rainbow' ? palette.tiles[i % palette.tiles.length] : palette.surface)

  const scene = (
    <div className="scene" key={round.key}>
      {round.mode === 'word' && (
        <>
          <motion.img className="wpic" src={moji(round.pic)} alt="" draggable={false}
            initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }} />
          <div className="slots" style={{ '--n': letters.length } as CSSProperties}>
            {letters.map((l, i) => {
              const on = solved || i < pos
              return (
                <span key={i} className="slot" data-on={on} data-now={!solved && i === pos}>
                  {on && <motion.b initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }}>{l}</motion.b>}
                </span>
              )
            })}
          </div>
        </>
      )}
      {round.mode !== 'word' && (
        // just the sum or take-away: nothing to count, she has to work it out
        <motion.div className="equation" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 16 }}>
          {round.a} {round.mode === 'add' ? '+' : '−'} {round.b} = <span className="q">{solved ? round.answer : '?'}</span>
        </motion.div>
      )}
    </div>
  )
  const bear = <div className="mascot-wrap"><Mascot state={mascot} onTap={tapBear} /></div>

  return (
      <div ref={stageRef} className={`stage tiles-${cfg.tileStyle}`}>
        <div className="blob b1" /><div className="blob b2" />
        <Dog active={screen === 'play' || screen === 'start'} poke={poke} />

        {screen === 'start' && (
          <div className="center">
            <div className="today">
              {Array.from({ length: cfg.dailyGoal }, (_, i) => (
                save.today[i]
                  ? <motion.img key={i} src={moji(save.today[i])} alt="" initial={{ scale: 0 }} animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 14, delay: i * 0.1 }} />
                  : <Gift key={i} />
              ))}
            </div>
            <Mascot state={goalMet ? 'sleep' : 'idle'} onTap={tapBear} />
            <motion.button
              className="play" data-small={goalMet} onPointerDown={start}
              initial={{ scale: 0 }} animate={{ scale: [1, 1.07, 1] }} whileTap={{ scale: 0.88 }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            >
              <svg viewBox="0 0 100 100"><path d="M38 26 L76 50 L38 74 Z" fill="#fff" stroke="#fff" strokeWidth="10" strokeLinejoin="round" /></svg>
            </motion.button>
            <motion.button className="album-btn" whileTap={{ scale: 0.88 }} onPointerDown={() => { sfx.pop(); setScreen('album') }} aria-label="album">
              <img src={moji('2B50')} alt="" />
            </motion.button>
          </div>
        )}

        {screen === 'play' && (
          <>
            <div className="stones">
              {Array.from({ length: STONES }, (_, i) => (
                <motion.div
                  key={i} className="stone" data-done={i < done} data-now={i === done}
                  animate={{ scale: i < done ? [1, 1.35, 1] : 1 }} transition={{ duration: 0.4 }}
                />
              ))}
              {free ? <img className="goal" src={moji('2B50')} alt="" /> : <Gift className="goal" />}
            </div>
            {cfg.input === 'draw' ? (
              <div className="body draw">
                <div className="side">{scene}{bear}</div>
                <DrawPad key={`${round.key}:${pos}`} locked={locked} solvedGlyph={solved ? expected : undefined} wiggle={padWiggle}
                  auto={cfg.submit === 'auto'} pauseMs={cfg.pauseMs} onSubmit={ink} onInk={() => sfx.tap()} />
              </div>
            ) : (
              <div className="body keys">
                <div className="mid">{bear}{scene}</div>
                <div className={`keyboard ${round.mode === 'word' ? 'letters' : 'numbers'}`} key={round.key}>
                  {candidates.map((o, i) => (
                    <Tile key={o} glyph={o} color={tileColor(i)} state={tileState(o)} wiggle={wiggles[o] ?? 0}
                      delay={0.1 + i * 0.015} onTap={(el) => key(o, el)} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {screen === 'gift' && (
          <div className="center">
            <Mascot state="celebrate" />
            {opened ? (
              <motion.img className="big-goal" src={moji(gift)} alt="" onPointerDown={afterGift}
                initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 180, damping: 9 }} />
            ) : (
              <motion.div className="big-goal" initial={{ scale: 0 }} animate={{ scale: 1, rotate: [0, -5, 5, -3, 3, 0] }}
                transition={{ scale: { type: 'spring', stiffness: 180, damping: 10 }, rotate: { duration: 1.2, repeat: Infinity, repeatDelay: 0.8 } }}>
                <Gift onTap={openGift} />
              </motion.div>
            )}
          </div>
        )}

        {screen === 'album' && (
          <div className="album">
            <motion.button className="pbtn back" whileTap={{ scale: 0.85 }} onPointerDown={() => { sfx.pop(); setScreen('start') }} aria-label="back">
              <svg viewBox="0 0 100 100"><path d="M58 26 L34 50 L58 74" /></svg>
            </motion.button>
            <div className="stickers">
              {STICKERS.map((c, i) => (
                <motion.img key={c} src={moji(c)} alt="" draggable={false} data-owned={save.stickers.includes(c)}
                  initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 16, delay: i * 0.012 }} />
              ))}
            </div>
          </div>
        )}
      </div>
  )
}
