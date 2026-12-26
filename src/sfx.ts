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

export const sfx = {
  tap() { if (enabled) tone(520, 380, 0, 0.07, 'triangle', 0.15) },
  correct() {
    if (!enabled) return
    tone(660, 660, 0, 0.16); tone(880, 880, 0.11, 0.18); tone(1320, 1320, 0.22, 0.32, 'sine', 0.14)
  },
  pop() { if (enabled) tone(900, 180, 0, 0.11, 'sine', 0.25) },
  whoosh() {
    if (!enabled) return
    const c = ac(), t = c.currentTime, dur = 0.38
    const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const src = c.createBufferSource(); src.buffer = buf
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2600, t + dur)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + dur * 0.5)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(f).connect(g).connect(c.destination); src.start(t)
  },
}
