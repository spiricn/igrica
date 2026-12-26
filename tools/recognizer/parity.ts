// Checks the TypeScript forward pass against PyTorch on a stored sample. Usage: node parity.ts
import { readFileSync } from 'node:fs'
import { forward, makeModel } from '../../src/recognizer/model.ts'

const dir = new URL('../../public/glyph-model/', import.meta.url)
const json = JSON.parse(readFileSync(new URL('model.json', dir), 'utf8'))
const buf = readFileSync(new URL('weights.bin', dir))
const m = makeModel(json, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
const t0 = performance.now()
const out = forward(m, Float32Array.from(m.parity.input))
const ms = performance.now() - t0
const diff = Math.max(...m.parity.logits.map((v, i) => Math.abs(v - out[i])))
console.log(`max |logit diff| ${diff.toFixed(4)}  forward ${ms.toFixed(1)} ms`)
if (diff > 0.02) { console.error('PARITY FAILED'); process.exit(1) }
