// PROTOTYPE, not part of the game yet: open the game's address with ?boss on the end.
// Lula fights a silly boss. Right answers hit the boss, wrong ones get her splatted, and now and then
// something happens that has nothing to do with the task: dodge, catch a bone, tickle the boss.
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import confetti from 'canvas-confetti'
import { motion } from 'motion/react'
import type { TargetAndTransition } from 'motion/react'
import { DrawPad } from './DrawPad.tsx'
import { judge as judgeInk } from './recognizer/index.ts'
import type { Pt } from './recognizer/index.ts'
import { music } from './music.ts'
import { sfx } from './sfx.ts'
import { LETTERS, NUMERALS, WORDS, moji } from './theme.ts'
import type { Cfg } from './theme.ts'

interface BossT { pic: string; throws: string; /** The picture looks away from Lula and needs turning round. */ flip?: boolean }
const BOSSES: BossT[] = [
  { pic: '1F409', throws: '2601', flip: true },   // dragon: sneezes puffs of smoke
  { pic: '1F419', throws: '1F41F' },  // octopus: flings fish
  { pic: '26C4', throws: '2744' },    // snowman: snowballs
  { pic: '1F916', throws: '1F4A1' },  // robot: light bulbs
  { pic: '1F47B', throws: '1F382' },  // ghost: cake
]
type Often = 'off' | 'some' | 'lots'
/** Chance that a reaction moment comes before a task. */
const CHANCE: Record<Often, number> = { off: 0, some: 0.35, lots: 0.7 }
interface Setup { boss: number; bossHp: number; lulaHp: number; often: Often; dodgeMs: number; dodgeCosts: boolean; /** Seconds to write each number or letter before the boss throws; 0 is no limit. */ answerS: number }
const DEFAULTS: Setup = { boss: 0, bossHp: 5, lulaHp: 3, often: 'some', dodgeMs: 1500, dodgeCosts: true, answerS: 12 }
/** A lost fight makes the next try a little kinder, down to this many boss hearts. */
const MIN_BOSS_HP = 3
const TICKLES = 5
const TICKLE_MS = 4000
const BONE_MS = 3200

interface Task { key: number; word: boolean; answer: string; pic: string; text: string }
const rnd = (n: number) => Math.floor(Math.random() * n)
function makeTask(key: number, prev?: Task): Task {
  for (;;) {
    const kind = rnd(3)
    let t: Task
    if (kind === 0) {
      const short = WORDS.filter((w) => w.word.length <= 4)
      const w = short[rnd(short.length)]
      t = { key, word: true, answer: w.word, pic: w.pic, text: '' }
    } else if (kind === 1) {
      const a = 1 + rnd(9), b = 1 + rnd(10 - a)
      t = { key, word: false, answer: String(a + b), pic: '', text: `${a} + ${b}` }
    } else {
      const a = 1 + rnd(10), b = 1 + rnd(a)
      t = { key, word: false, answer: String(a - b), pic: '', text: `${a} − ${b}` }
    }
    if (t.answer !== prev?.answer) return t
  }
}

type Phase = 'setup' | 'task' | 'busy' | 'dodge' | 'bone' | 'tickle' | 'won' | 'lost'
type LulaFx = 'idle' | 'attack' | 'hit' | 'jump' | 'down' | 'cheer'
type BossFx = 'idle' | 'hit' | 'throw' | 'dizzy' | 'dance' | 'friend'

const LULA: Record<LulaFx, TargetAndTransition> = {
  idle: { x: 0, y: [0, -3, 0], rotate: 0, transition: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' } },
  attack: { x: ['0%', '150%', '0%'], y: [0, -18, 0], rotate: [0, 12, 0], transition: { duration: 0.55, ease: 'easeInOut' } },
  hit: { x: [0, -8, 0], rotate: [0, -18, 8, 0], transition: { duration: 0.6 } },
  jump: { y: ['0%', '-95%', '0%'], rotate: [0, -10, 0], transition: { duration: 0.75, ease: 'easeOut' } },
  down: { y: '18%', rotate: 180, transition: { type: 'spring', stiffness: 160, damping: 9 } },
  cheer: { y: ['0%', '-25%', '0%'], rotate: [-6, 6, -6], transition: { duration: 0.45, repeat: Infinity } },
}
const BOSS: Record<BossFx, TargetAndTransition> = {
  idle: { rotate: [-3, 3, -3], y: 0, scale: 1, transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' } },
  hit: { rotate: [0, 360], scale: [1, 0.8, 1], transition: { duration: 0.6 } },
  throw: { rotate: [0, 14, -10, 0], scale: [1, 1.15, 1], transition: { duration: 0.5 } },
  dizzy: { rotate: [-14, 14, -14], scale: 0.95, transition: { duration: 0.5, repeat: Infinity, ease: 'easeInOut' } },
  dance: { y: ['0%', '-14%', '0%'], rotate: [-10, 10, -10], transition: { duration: 0.5, repeat: Infinity } },
  friend: { scale: 0.7, y: ['0%', '-10%', '0%'], rotate: 0, transition: { duration: 0.7, repeat: Infinity } },
}

export function BossLab({ cfg }: { cfg: Cfg }) {
  const [setup, setSetup] = useState<Setup>(DEFAULTS)
  const [phase, setPhaseState] = useState<Phase>('setup')
  const phaseRef = useRef<Phase>('setup')
  const setPhase = (p: Phase) => { phaseRef.current = p; setPhaseState(p) }
  const [bossHp, setBossHpState] = useState(0)
  const [lulaHp, setLulaHpState] = useState(0)
  const hp = useRef({ boss: 0, lula: 0 })
  const [bossMax, setBossMax] = useState(0)
  const [task, setTask] = useState<Task>(() => makeTask(0))
  const [pos, setPos] = useState(0)
  const [solved, setSolved] = useState(false)
  const [padWiggle, setPadWiggle] = useState(0)
  const [lula, setLula] = useState<LulaFx>('idle')
  const [boss, setBoss] = useState<BossFx>('idle')
  /** Something flying from the boss at Lula. `dodged`: it sails past her. */
  const [shot, setShot] = useState<{ id: number; ms: number; dodged: boolean } | null>(null)
  const [splat, setSplat] = useState(0)
  const [tickles, setTickles] = useState(0)
  const ticklesRef = useRef(0)
  const [boneId, setBoneId] = useState(0)
  const dodged = useRef(false)
  const tries = useRef(0)
  const seq = useRef(0)
  const stage = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)) }
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => clearTimers, [])
  // the fight has its own tune; the calm one comes back on the settings screen and on leaving
  useEffect(() => { music.mode(phase === 'setup' ? 'calm' : 'battle') }, [phase])
  useEffect(() => () => music.mode('calm'), [])
  /** How much of the time to answer is left, 1 to 0. The clock only runs while she can write. */
  const [left, setLeft] = useState(1)
  const leftRef = useRef(1)
  const timeUp = useRef<() => void>(() => {})
  useEffect(() => {
    if (phase !== 'task' || !setup.answerS) return
    const t = window.setInterval(() => {
      leftRef.current -= 0.1 / setup.answerS
      setLeft(leftRef.current)
      if (leftRef.current <= 0) timeUp.current()
    }, 100)
    return () => clearInterval(t)
  }, [phase, setup.answerS])
  const wind = () => { leftRef.current = 1; setLeft(1) }

  const who = BOSSES[setup.boss]
  const setBossHp = (n: number) => { hp.current.boss = n; setBossHpState(n) }
  const setLulaHp = (n: number) => { hp.current.lula = n; setLulaHpState(n) }
  const party = (count: number) => {
    const r = stage.current?.getBoundingClientRect()
    if (r) void confetti({ particleCount: count, spread: 90, startVelocity: 40, scalar: 1.2, origin: { x: (r.left + r.width * 0.3) / innerWidth, y: (r.top + r.height * 0.4) / innerHeight } })
  }

  // ── the turn order ──
  const nextTask = () => {
    setTask((prev) => makeTask(++seq.current, prev))
    setPos(0); setSolved(false); setPadWiggle(0); setLula('idle'); setBoss('idle'); wind()
    setPhase('task')
  }
  /** Before a task, sometimes, a moment that is about quick fingers, not about the answer. */
  const turn = () => {
    setLula('idle'); setBoss('idle')
    if (rnd(100) >= CHANCE[setup.often] * 100) return nextTask()
    const hurt = hp.current.lula < setup.lulaHp
    const kinds: Phase[] = ['dodge', 'tickle', ...(hurt ? ['bone', 'bone'] as Phase[] : [])]
    const kind = kinds[rnd(kinds.length)]
    if (kind === 'dodge') startDodge()
    else if (kind === 'bone') startBone()
    else startTickle()
  }

  const begin = (retry = false) => {
    clearTimers()
    tries.current = retry ? tries.current + 1 : 0
    const max = Math.max(MIN_BOSS_HP, setup.bossHp - tries.current)
    setBossMax(max); setBossHp(max); setLulaHp(setup.lulaHp)
    setShot(null); setSplat(0); sfx.pop()
    nextTask()
  }

  const hitBoss = () => {
    setBoss('hit'); sfx.bonk()
    setBossHp(hp.current.boss - 1)
    if (hp.current.boss > 0) { later(turn, 1000); return }
    later(() => { setPhase('won'); setBoss('friend'); setLula('cheer'); sfx.correct(); party(220); later(() => sfx.yip(), 500) }, 800)
  }
  const hitLula = (then: () => void) => {
    setLula('hit'); setSplat((n) => n + 1); sfx.splat()
    setLulaHp(hp.current.lula - 1)
    if (hp.current.lula > 0) { later(() => { setLula('idle'); then() }, 900); return }
    later(() => { setPhase('lost'); setLula('down'); setBoss('dance'); sfx.flop() }, 700)
  }
  /** The boss throws; `ms` is how long the thing is in the air. */
  const throwAt = (ms: number, land: () => void) => {
    setBoss('throw'); sfx.tap()
    setShot({ id: ++seq.current, ms, dodged: false })
    later(() => { setBoss('idle'); land() }, ms)
  }

  // ── tasks ──
  const letters = [...task.answer]
  const expected = task.word ? letters[pos] : task.answer
  const answer = (ok: boolean) => {
    if (phaseRef.current !== 'task') return
    if (!ok) {
      // a wrong answer: the boss gets a throw in, then she tries the same thing again
      setPhase('busy')
      throwAt(650, () => { setShot(null); hitLula(() => { wind(); setPhase('task') }) })
      return
    }
    if (task.word && pos < letters.length - 1) { sfx.pop(); setPos(pos + 1); setPadWiggle(0); wind(); return }
    setSolved(true); setPhase('busy'); setLula('attack')
    later(hitBoss, 280)
  }
  // too slow counts like a wrong answer: the boss gets a throw in and the clock starts again
  useEffect(() => { timeUp.current = () => answer(false) })
  const ink = async (strokes: Pt[][], _el: HTMLElement, final: boolean) => {
    if (phaseRef.current !== 'task') return
    const { ok } = await judgeInk('model', strokes, task.word ? LETTERS : NUMERALS, expected, cfg.match)
    if (!ok && !final) return
    if (!ok) setPadWiggle((w) => w + 1)
    answer(ok)
  }

  // For playing a fight by hand in development: __boss(true) answers right (a word takes one call per letter), __boss(false) wrong.
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __boss?: (ok: boolean) => void }
    w.__boss = answer
    return () => { delete w.__boss }
  })

  // ── reaction moments ──
  /** The boss winds up and throws: tap Lula so she jumps over it. */
  function startDodge() {
    setPhase('dodge'); dodged.current = false; setBoss('dizzy')
    later(() => throwAt(setup.dodgeMs, () => {
      if (phaseRef.current !== 'dodge') return
      if (dodged.current) { later(() => { setShot(null); nextTask() }, 450); return }
      setShot(null)
      if (setup.dodgeCosts) hitLula(nextTask)
      else { setLula('hit'); setSplat((n) => n + 1); sfx.splat(); later(nextTask, 900) }
    }), 700)
  }
  const tapLula = () => {
    if (phaseRef.current !== 'dodge' || dodged.current) return
    dodged.current = true
    setLula('jump'); sfx.boing()
    setShot((s) => (s ? { ...s, dodged: true } : s))
    later(() => setLula('idle'), 760)
  }
  /** A bone sails across: catch it to get a heart back. */
  function startBone() {
    setPhase('bone'); setBoneId(++seq.current)
    later(() => { if (phaseRef.current === 'bone') { setBoneId(0); nextTask() } }, BONE_MS)
  }
  const tapBone = () => {
    if (phaseRef.current !== 'bone') return
    clearTimers(); setBoneId(0); setPhase('busy')
    setLulaHp(Math.min(setup.lulaHp, hp.current.lula + 1)); setLula('cheer'); sfx.yip()
    later(nextTask, 900)
  }
  /** The boss goes dizzy: tickle it enough times, quickly, for a free hit. */
  function startTickle() {
    setPhase('tickle'); setBoss('dizzy'); ticklesRef.current = 0; setTickles(0)
    later(() => { if (phaseRef.current === 'tickle') nextTask() }, TICKLE_MS)
  }
  const tapBoss = () => {
    if (phaseRef.current !== 'tickle') return
    const n = ++ticklesRef.current
    setTickles(n); sfx.tap()
    if (n < TICKLES) return
    clearTimers(); setPhase('busy'); hitBoss()
  }

  const hearts = (n: number, max: number) => Array.from({ length: max }, (_, i) => <img key={i} src={moji('2764')} alt="" data-on={i < n} />)
  const pick = <K extends keyof Setup>(k: K, v: Setup[K]) => setSetup((s) => ({ ...s, [k]: v }))
  const step = (k: 'bossHp' | 'lulaHp' | 'dodgeMs' | 'answerS', by: number, lo: number, hi: number) =>
    setSetup((s) => ({ ...s, [k]: Math.max(lo, Math.min(hi, s[k] + by)) }))

  if (phase === 'setup') {
    return (
      <div ref={stage} className="stage">
        <div className="bf-setup">
          <h1>Boss fight prototype</h1>
          <div className="bf-bosses">
            {BOSSES.map((b, i) => (
              <button key={b.pic} data-on={i === setup.boss} onClick={() => pick('boss', i)}><img src={moji(b.pic)} alt="" /></button>
            ))}
          </div>
          <label>Boss hearts <span><button onClick={() => step('bossHp', -1, 3, 9)}>−</button><b>{setup.bossHp}</b><button onClick={() => step('bossHp', 1, 3, 9)}>+</button></span></label>
          <label>Lula hearts <span><button onClick={() => step('lulaHp', -1, 1, 6)}>−</button><b>{setup.lulaHp}</b><button onClick={() => step('lulaHp', 1, 1, 6)}>+</button></span></label>
          <label>Reaction moments <span className="bf-seg">
            {(['off', 'some', 'lots'] as Often[]).map((o) => <button key={o} data-on={setup.often === o} onClick={() => pick('often', o)}>{o}</button>)}
          </span></label>
          <label>Time to answer <span><button onClick={() => step('answerS', -2, 0, 30)}>−</button><b>{setup.answerS ? `${setup.answerS} s` : 'no limit'}</b><button onClick={() => step('answerS', 2, 0, 30)}>+</button></span></label>
          <label>Time to dodge <span><button onClick={() => step('dodgeMs', -250, 750, 3000)}>−</button><b>{(setup.dodgeMs / 1000).toFixed(2)} s</b><button onClick={() => step('dodgeMs', 250, 750, 3000)}>+</button></span></label>
          <label>A missed dodge costs a heart <span className="bf-seg">
            <button data-on={setup.dodgeCosts} onClick={() => pick('dodgeCosts', true)}>yes</button>
            <button data-on={!setup.dodgeCosts} onClick={() => pick('dodgeCosts', false)}>no</button>
          </span></label>
          <motion.button className="play" onClick={() => begin()} whileTap={{ scale: 0.9 }}>
            <svg viewBox="0 0 100 100"><path d="M38 26 L76 50 L38 74 Z" fill="#fff" stroke="#fff" strokeWidth="10" strokeLinejoin="round" /></svg>
          </motion.button>
        </div>
      </div>
    )
  }

  const over = phase === 'won' || phase === 'lost'
  return (
    <div ref={stage} className="stage">
      <div className="bossfight">
        <div className="bf-left">
          <div className="arena">
            <div className="hp hp-lula">{hearts(lulaHp, setup.lulaHp)}</div>
            <div className="hp hp-boss">{hearts(bossHp, bossMax)}</div>
            <motion.div className="bf-lula" data-tap={phase === 'dodge'} animate={LULA[lula]} onPointerDown={tapLula}>
              <img src={`${import.meta.env.BASE_URL}dog/full.webp`} alt="" draggable={false} />
              {splat > 0 && lula === 'hit' && <motion.img key={splat} className="bf-splat" src={moji(who.throws)} alt=""
                initial={{ scale: 0.4, opacity: 1 }} animate={{ scale: 1.5, opacity: 0 }} transition={{ duration: 0.7 }} />}
            </motion.div>
            <motion.div className="bf-boss" data-tap={phase === 'tickle'} animate={BOSS[boss]} onPointerDown={tapBoss}>
              <img src={moji(who.pic)} alt="" draggable={false} style={who.flip ? { scale: '-1 1' } : undefined} />
            </motion.div>
            {phase === 'tickle' && <div className="bf-pips">{Array.from({ length: TICKLES }, (_, i) => <i key={i} data-on={i < tickles} />)}</div>}
            {shot && (
              <motion.img key={shot.id} className="bf-shot" src={moji(who.throws)} alt="" draggable={false}
                initial={{ left: '68%', y: '0%', rotate: 0 }}
                animate={{ left: shot.dodged ? '-25%' : '10%', y: ['0%', '-140%', '0%'], rotate: -540 }}
                transition={{ duration: shot.ms / 1000, ease: 'linear', y: { duration: shot.ms / 1000, ease: 'easeInOut' } }} />
            )}
            {boneId > 0 && (
              <motion.img key={boneId} className="bf-bone" src={moji('1F9B4')} alt="" draggable={false} onPointerDown={tapBone}
                initial={{ left: '-18%', top: '55%', rotate: 0 }} animate={{ left: '105%', top: ['55%', '5%', '45%'], rotate: 720 }}
                transition={{ duration: BONE_MS / 1000, ease: 'linear' }} />
            )}
          </div>
          {setup.answerS > 0 && !over && <div className="bf-clock" data-low={left < 0.3} data-run={phase === 'task'}><i style={{ width: `${Math.max(0, left) * 100}%` }} /></div>}
          <div className="scene" key={task.key}>
            {!over && task.word && (
              <>
                <motion.img className="wpic" src={moji(task.pic)} alt="" draggable={false} initial={{ scale: 0 }} animate={{ scale: 1 }} />
                <div className="slots" style={{ '--n': letters.length } as CSSProperties}>
                  {letters.map((l, i) => (
                    <span key={i} className="slot" data-on={solved || i < pos} data-now={!solved && i === pos}>{(solved || i < pos) && <b>{l}</b>}</span>
                  ))}
                </div>
              </>
            )}
            {!over && !task.word && (
              <motion.div className="equation" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}>
                {task.text} = <span className="q">{solved ? task.answer : '?'}</span>
              </motion.div>
            )}
            {over && (
              <div className="bf-over">
                <motion.button className="play" onClick={() => begin(phase === 'lost')} initial={{ scale: 0 }} animate={{ scale: [1, 1.07, 1] }}
                  transition={{ duration: 1.6, repeat: Infinity }} whileTap={{ scale: 0.9 }} aria-label="again">
                  <svg viewBox="0 0 100 100"><path d="M72 50 A22 22 0 1 1 61 31 M60 14 L63 32 L45 34" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </motion.button>
                <button className="bf-back" onClick={() => { clearTimers(); setPhase('setup') }}>settings</button>
              </div>
            )}
          </div>
        </div>
        <DrawPad key={`${task.key}:${pos}`} locked={phase !== 'task'} solvedGlyph={solved ? expected : undefined} wiggle={padWiggle}
          auto={cfg.submit === 'auto'} pauseMs={cfg.pauseMs} onSubmit={ink} onInk={() => sfx.tap()} />
      </div>
    </div>
  )
}
