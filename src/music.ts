// Calm background music, made up as it goes: soft held chords with a slow, sparse melody over them.
import { audio, soundOn } from './sfx.ts'

const BEAT = 0.8
const BAR = 4
/** Root notes of the chords, one bar each: C, A minor, F, G, round and round. */
const CHORDS = [[130.81, 196.0, 329.63], [110.0, 164.81, 261.63], [87.31, 174.61, 261.63], [98.0, 196.0, 293.66]]
/** C major pentatonic over two octaves: any of these sits well on any of the chords. */
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25]

let out: GainNode | undefined
let timer = 0
let nextBar = 0
let bar = 0
let at = 3
/** 'battle' is the boss-fight tune: the same key, but quick and bouncy. */
let mode: 'calm' | 'battle' = 'calm'
const BATTLE_BEAT = 0.3
/** Bass notes for the battle tune, a bar each: C, C, F, G. */
const BASS = [[65.41, 98.0], [65.41, 98.0], [87.31, 130.81], [98.0, 146.83]]

function note(f: number, t: number, attack: number, dur: number, vol: number, type: OscillatorType) {
  const c = audio(), o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.value = f
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(out!)
  o.start(t); o.stop(t + dur + 0.05)
}

/** An oom-pah bass with a skipping tune on top: eight quick beats to the bar. */
function playBattleBar(t: number) {
  const [root, fifth] = BASS[bar % BASS.length]
  for (let b = 0; b < 8; b++) {
    const when = t + b * BATTLE_BEAT
    note(b % 2 ? fifth * 2 : root * 2, when, 0.01, BATTLE_BEAT * 0.8, b % 2 ? 0.07 : 0.12, 'triangle')
    if (b % 4 === 3 && Math.random() < 0.5) continue
    // mostly steps, now and then a hop, and it comes home to C at the end of every fourth bar
    const home = bar % 4 === 3 && b === 7
    at = home ? 5 : Math.max(0, Math.min(SCALE.length - 1, at + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]))
    note(SCALE[at], when, 0.01, BATTLE_BEAT * 1.1, 0.1, 'square')
  }
  bar++
}

function playBar(t: number) {
  // the chord swells in and fades across the whole bar, overlapping the next
  for (const f of CHORDS[bar % CHORDS.length]) note(f, t, BEAT * 1.5, BEAT * BAR * 1.25, 0.09, 'sine')
  // the melody wanders a step or two at a time and often rests, like a slow music box
  for (let b = 0; b < BAR; b++) {
    if (Math.random() < (b === 0 ? 0.25 : 0.45)) continue
    at = Math.max(0, Math.min(SCALE.length - 1, at + Math.round((Math.random() - 0.5) * 4)))
    note(SCALE[at], t + b * BEAT, 0.04, BEAT * 2.6, 0.1, 'triangle')
  }
  bar++
}

function tick() {
  const c = audio()
  // keep a little ahead of the clock; after a long pause, pick up from now rather than catching up
  if (nextBar < c.currentTime) nextBar = c.currentTime + 0.2
  while (nextBar < c.currentTime + 1.5) {
    if (mode === 'battle') { playBattleBar(nextBar); nextBar += BATTLE_BEAT * 8 } else { playBar(nextBar); nextBar += BEAT * BAR }
  }
}

export const music = {
  /** Needs a tap first in a browser; calling it again is harmless. */
  start() {
    if (timer || !soundOn()) return
    const c = audio()
    if (!out) {
      out = c.createGain(); out.gain.value = 0.28
      const soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 1600; soft.Q.value = 0.3
      out.connect(soft).connect(c.destination)
    }
    tick()
    timer = window.setInterval(tick, 400)
  },
  stop() { clearInterval(timer); timer = 0 },
  /** Switch tune; it changes over at the next bar. */
  mode(m: 'calm' | 'battle') { mode = m },
}
