// Synth sound effects. The game has no spoken prompts: every round is shown, not said.
let ctx: AudioContext | undefined
let enabled = true
export const setSound = (on: boolean) => { enabled = on }

function ac() {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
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
  o.connect(g).connect(c.destination)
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
  src.connect(f).connect(g).connect(c.destination); src.start(t)
}

export const sfx = {
  tap() { if (enabled) tone(520, 380, 0, 0.07, 'triangle', 0.15) },
  correct() {
    if (!enabled) return
    tone(660, 660, 0, 0.16); tone(880, 880, 0.11, 0.18); tone(1320, 1320, 0.22, 0.32, 'sine', 0.14)
  },
  pop() { if (enabled) tone(900, 180, 0, 0.11, 'sine', 0.25) },
  // ── the dog ──
  /** Slide-whistle up, for popping into view. */
  boing() { if (enabled) tone(260, 980, 0, 0.38, 'sine', 0.2) },
  /** Two squeaky barks. */
  yip() {
    if (!enabled) return
    tone(900, 420, 0, 0.09, 'square', 0.1); tone(1050, 460, 0.16, 0.11, 'square', 0.1)
  },
  /** Little paws running. */
  patter() {
    if (!enabled) return
    for (let i = 0; i < 22; i++) tone(i % 2 ? 420 : 330, 180, i * 0.075, 0.035, 'triangle', 0.16)
  },
  /** A cartoon shriek: jumps up, wobbles, trails off as she runs away. */
  scream() {
    if (!enabled) return
    const c = ac(), t = c.currentTime + 0.65, dur = 1.25
    const o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), depth = c.createGain()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(520, t)
    o.frequency.exponentialRampToValueAtTime(1500, t + 0.12)
    o.frequency.setValueAtTime(1500, t + 0.8)
    o.frequency.exponentialRampToValueAtTime(700, t + dur)
    lfo.frequency.value = 13; depth.gain.value = 90
    lfo.connect(depth).connect(o.frequency)
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.8
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.05)
    g.gain.setValueAtTime(0.16, t + 0.8)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(f).connect(g).connect(c.destination)
    o.start(t); lfo.start(t); o.stop(t + dur + 0.02); lfo.stop(t + dur + 0.02)
  },
  /** Sniff, sniff, sniff. */
  sniff() {
    if (!enabled) return
    for (const at of [0.55, 0.9, 1.25]) noise(at, 0.2, 900, 2600, 0.2)
  },
}
