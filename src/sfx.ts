// Synth sound effects. The game has no spoken prompts: every round is shown, not said.
let ctx: AudioContext | undefined
let enabled = true
export const setSound = (on: boolean) => { enabled = on }

export const soundOn = () => enabled
/** The one audio clock everything plays on (the music uses it too). */
export const audio = () => ac()

function ac() {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Everything plays through here: turned down, with the sharp top end rolled off. */
let master: AudioNode | undefined
function out() {
  if (master) return master
  const c = ac(), g = c.createGain(), f = c.createBiquadFilter()
  g.gain.value = 0.5
  f.type = 'lowpass'; f.frequency.value = 2800; f.Q.value = 0.3
  g.connect(f).connect(c.destination)
  return (master = g)
}

function tone(f0: number, f1: number, at: number, dur: number, type: OscillatorType = 'sine', vol = 0.18) {
  const c = ac(), t = c.currentTime + at
  const o = c.createOscillator(), g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(f0, t)
  o.frequency.exponentialRampToValueAtTime(f1, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(out())
  o.start(t); o.stop(t + dur + 0.02)
}

function noise(at: number, dur: number, f0: number, f1: number, vol: number) {
  const c = ac(), t = c.currentTime + at
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const src = c.createBufferSource(); src.buffer = buf
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f).connect(g).connect(out()); src.start(t)
}

export const sfx = {
  tap() { if (enabled) tone(520, 380, 0, 0.07, 'triangle', 0.15) },
  correct() {
    if (!enabled) return
    tone(523, 523, 0, 0.18); tone(659, 659, 0.12, 0.2); tone(784, 784, 0.24, 0.36, 'sine', 0.15)
  },
  pop() { if (enabled) tone(900, 180, 0, 0.11, 'sine', 0.25) },
  // ── boss fights ──
  /** A hit on the boss: a hollow cartoon bonk. */
  bonk() { if (enabled) { tone(300, 120, 0, 0.14, 'sine', 0.3); tone(620, 300, 0.02, 0.08, 'triangle', 0.14) } },
  /** Something soft landing on Lula. */
  splat() { if (enabled) { noise(0, 0.22, 900, 250, 0.22); tone(200, 90, 0, 0.16, 'sine', 0.2) } },
  /** She flops over: a slide-whistle down, more funny than sad. */
  flop() { if (enabled) { tone(700, 160, 0, 0.6, 'sine', 0.2); tone(160, 110, 0.62, 0.18, 'triangle', 0.2) } },
  // ── the dog ──
  /** Slide-whistle up, for popping into view. */
  boing() { if (enabled) tone(260, 980, 0, 0.38, 'sine', 0.2) },
  /** Two squeaky barks. */
  yip() {
    if (!enabled) return
    tone(780, 420, 0, 0.1, 'triangle', 0.13); tone(880, 460, 0.16, 0.12, 'triangle', 0.13)
  },
  /** Little paws running. */
  patter() {
    if (!enabled) return
    for (let i = 0; i < 22; i++) tone(i % 2 ? 420 : 330, 180, i * 0.075, 0.035, 'triangle', 0.11)
  },
  /** A cartoon yelp, kept soft on the ears: swoops up and trails off as she runs away. */
  scream() {
    if (!enabled) return
    const c = ac(), t = c.currentTime + 0.65, dur = 0.7
    const o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), depth = c.createGain()
    // triangle, not sawtooth, and a peak under 1 kHz: the harsh part of the old shriek was its buzz around 1.5–3 kHz
    o.type = 'triangle'
    o.frequency.setValueAtTime(440, t)
    o.frequency.exponentialRampToValueAtTime(920, t + 0.15)
    o.frequency.setValueAtTime(920, t + 0.35)
    o.frequency.exponentialRampToValueAtTime(480, t + dur)
    lfo.frequency.value = 6; depth.gain.value = 12
    lfo.connect(depth).connect(o.frequency)
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200; f.Q.value = 0.5
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.11, t + 0.1)
    g.gain.setValueAtTime(0.11, t + 0.35)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(f).connect(g).connect(out())
    o.start(t); lfo.start(t); o.stop(t + dur + 0.02); lfo.stop(t + dur + 0.02)
  },
  /** Sniff, sniff, sniff. */
  sniff() {
    if (!enabled) return
    for (const at of [0.55, 0.9, 1.25]) noise(at, 0.2, 700, 1800, 0.14)
  },
}
