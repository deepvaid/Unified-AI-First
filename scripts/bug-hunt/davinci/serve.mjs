/**
 * Serves a build with stand-ins for the two AI endpoints, for the Da Vinci checks:
 *   node scripts/bug-hunt/davinci/serve.mjs --dist=dist --port=5296
 * /api/gemini replays recordings (record.mjs). /api/tts streams quiet sound, as long as asked for.
 * A check says how each should behave with an `x-dv` header (see `behave` in lib.mjs):
 *   { "gemini": "ok" | "429" | "500" | "empty" | "broken" | "page" | "slow", "tts": "ok" | "slow" | "stall" | "500" | "silent",
 *     "wait": <ms before the first byte>, "seconds": <of sound>, "take": <which asking of the same question> }
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { arg } from '../lib.mjs'
import { answer, missing } from './record.mjs'

const DIST = path.resolve(arg('dist', 'dist'))
const PORT = Number(arg('port', 5296))
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp4': 'video/mp4' }
const RATE = 24000
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** `seconds` of a quiet 220 Hz tone, as the voice service sends it (16-bit, 24 kHz, mono). */
function tone(seconds) {
  const samples = Math.round(RATE * seconds)
  const sound = Buffer.alloc(samples * 2)
  for (let i = 0; i < samples; i++) sound.writeInt16LE(Math.round(900 * Math.sin((2 * Math.PI * 220 * i) / RATE)), i * 2)
  return sound
}
function wav(pcm) {
  const head = Buffer.alloc(44)
  head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22)
  head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([head, pcm])
}

async function api(req, res) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
  const how = JSON.parse(req.headers['x-dv'] || '{}')
  const json = (status, value) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(typeof value === 'string' ? value : JSON.stringify(value)) }
  if (how.wait) await sleep(how.wait)
  if (req.url.startsWith('/api/gemini')) {
    switch (how.gemini) {
      case '429': return json(429, { error: 'Too many requests.' })
      case '500': return json(500, { error: 'failed' })
      case 'empty': return json(200, { reply: '', speech: '' })
      case 'broken': return json(200, '{"reply":"Focus on')
      case 'page': res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end('<!doctype html><title>Sign in</title>')
      case 'say': return json(200, how.answer)
      default: { const { status, body: reply } = await answer(body, how.take ?? 0); return json(status, reply) }
    }
  }
  if (how.tts === '500') return json(500, { error: 'failed' })
  if (how.tts === 'silent') return json(502, { error: 'TTS returned no audio' })
  const sound = tone(how.seconds ?? 0.2)
  if (!body.stream) { res.writeHead(200, { 'Content-Type': 'audio/wav' }); return res.end(wav(sound)) }
  res.writeHead(200, { 'Content-Type': 'audio/l16; rate=24000' })
  if (how.tts === 'stall') { res.write(sound.subarray(0, RATE)); return } // half a second, then nothing more
  for (let at = 0; at < sound.length; at += RATE) { res.write(sound.subarray(at, at + RATE)); await sleep(5) }
  res.end()
}

http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) return void api(req, res).catch((error) => { res.writeHead(500); res.end(String(error.message)) })
  if (req.url === '/__missing') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify([...new Set(missing)])) }
  const wanted = path.join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname))
  const file = wanted.startsWith(DIST) && fs.existsSync(wanted) && fs.statSync(wanted).isFile() ? wanted : path.join(DIST, 'index.html')
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': file.includes('/assets/') ? 'max-age=3600' : 'no-store' })
  fs.createReadStream(file).pipe(res)
}).listen(PORT, '127.0.0.1', () => console.log(`${DIST} on http://127.0.0.1:${PORT}`))
