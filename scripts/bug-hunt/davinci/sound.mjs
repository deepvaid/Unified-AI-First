/** Quiet sound in place of the voice service's, for the Da Vinci checks (serve.mjs, live.mjs). */
export const RATE = 24000

/** `seconds` of a quiet 220 Hz tone, as the voice service sends it (16-bit, 24 kHz, mono). */
export function tone(seconds) {
  const samples = Math.round(RATE * seconds)
  const sound = Buffer.alloc(samples * 2)
  for (let i = 0; i < samples; i++) sound.writeInt16LE(Math.round(900 * Math.sin((2 * Math.PI * 220 * i) / RATE)), i * 2)
  return sound
}
export function wav(pcm) {
  const head = Buffer.alloc(44)
  head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22)
  head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([head, pcm])
}
