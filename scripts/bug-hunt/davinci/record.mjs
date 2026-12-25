/**
 * The advisor's answers for the Da Vinci checks: replayed from recordings, so a check can run again and
 * again for nothing and get the same answer. Only this file asks the real service, only with
 * DAVINCI_LIVE=1, and never more than MAX_LIVE times per DAVINCI_WAVE.
 *   DAVINCI_RECORDINGS   the folder the recordings are kept in (default output/bug-hunt/davinci/recordings)
 *   DAVINCI_ENV          the env file with the service's key (default .env.local); it is never printed
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { ROOT } from '../lib.mjs'
import { generateReply, GeminiError } from '../../../src/server/gemini.ts'

const DIR = process.env.DAVINCI_RECORDINGS ?? path.join(ROOT, 'output/bug-hunt/davinci/recordings')
const BUDGET = path.join(DIR, 'live-calls.json')
const MAX_LIVE = 190
const wave = process.env.DAVINCI_WAVE ?? 'unnamed'
fs.mkdirSync(DIR, { recursive: true })

const hash = (value) => crypto.createHash('sha1').update(JSON.stringify(value)).digest('hex').slice(0, 16)
/** The page the question is asked from hardly changes the answer: it is left out of what tells recordings apart. */
const facts = (context) => String(context ?? '').replace(/^Current page:.*$/m, '')
const said = (history) => (history ?? []).map((turn) => `${turn.role}: ${turn.text}`)
const nameOf = (body, take) => ({ exact: hash([body.text, said(body.history), facts(body.context), take]), loose: hash([body.text, said(body.history).filter((l) => l.startsWith('user')), take]) })
const words = (text) => String(text ?? '').trim().toLowerCase()

/** Recordings by question and what was asked before it, and by the question's words alone. */
const loose = new Map()
const byWords = new Map()
for (const file of fs.readdirSync(DIR)) {
  if (!/^[0-9a-f]{16}\.json$/.test(file)) continue
  const kept = JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8'))
  loose.set(kept.loose, file)
  if (!kept.history.length || !byWords.has(words(kept.text))) byWords.set(words(kept.text), file)
}
/** Questions nothing is recorded for, in this run. */
export const missing = []

export function liveCalls() {
  try { return JSON.parse(fs.readFileSync(BUDGET, 'utf8')) } catch { return {} }
}
export function countLive(kind = 'advisor') {
  const spent = liveCalls()
  const used = Object.values(spent[wave] ?? {}).reduce((sum, n) => sum + n, 0)
  if (used >= MAX_LIVE) return false
  spent[wave] = { ...spent[wave], [kind]: (spent[wave]?.[kind] ?? 0) + 1 }
  fs.writeFileSync(BUDGET, JSON.stringify(spent, null, 1))
  return true
}
export const serviceKey = () => /^GEMINI_API_KEY\s*=\s*["']?([^"'\r\n]+)/m.exec(fs.readFileSync(process.env.DAVINCI_ENV ?? path.join(ROOT, '.env.local'), 'utf8'))?.[1]

/** The answer to one question, as api/gemini.ts gives it: `{ status, body }`. `take` tells repeated askings apart. */
export async function answer(body, take = 0) {
  const name = nameOf(body, take)
  const read = (file) => ({ status: 200, body: JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8')).answer })
  if (fs.existsSync(path.join(DIR, `${name.exact}.json`))) return read(`${name.exact}.json`)
  if (process.env.DAVINCI_LIVE !== '1') {
    const near = loose.get(name.loose) ?? byWords.get(words(body.text))
    if (near) return read(near)
    missing.push(body.text)
    return { status: 503, body: { error: 'nothing recorded for this question' } }
  }
  if (!countLive()) { missing.push(body.text); return { status: 503, body: { error: 'this wave has used its live calls' } } }
  try {
    const reply = await generateReply(body.text ?? '', { apiKey: serviceKey(), history: body.history, context: body.context, places: body.places, mode: body.mode })
    fs.writeFileSync(path.join(DIR, `${name.exact}.json`), JSON.stringify({ loose: name.loose, wave, text: body.text, history: said(body.history), context: body.context, answer: reply }, null, 1))
    loose.set(name.loose, `${name.exact}.json`)
    byWords.set(words(body.text), `${name.exact}.json`)
    return { status: 200, body: reply }
  } catch (error) {
    return { status: error instanceof GeminiError ? error.status : 500, body: { error: 'the service did not answer' } }
  }
}
