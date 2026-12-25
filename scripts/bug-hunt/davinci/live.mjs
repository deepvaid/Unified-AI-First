/**
 * A deployed site in place of serve.mjs (`--base=https://…`). Its own advisor answers, from its own page, and every
 * question asked is counted: past MOST none is. A question already answered there is not asked again. The voice stays
 * a quiet tone unless a check asks for the real one (`page.behave({ tts: 'real' })`), and failures are made here.
 *   DAVINCI_SITE_CALLS   the folder the count and the answers are kept in (default output/bug-hunt/davinci/live)
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { ROOT } from '../lib.mjs'
import { tone, wav } from './sound.mjs'

const DIR = process.env.DAVINCI_SITE_CALLS ?? path.join(ROOT, 'output/bug-hunt/davinci/live')
const MOST = { gemini: 75, tts: 20 }
const LOG = path.join(DIR, 'calls.txt')

/** One line per paid call, so that several checks at once share one count. */
export function spent() {
  const lines = fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').split('\n') : []
  return Object.fromEntries(Object.keys(MOST).map((kind) => [kind, lines.filter((line) => line.startsWith(kind)).length]))
}
function pay(kind, what) {
  if (spent()[kind] >= MOST[kind]) return false
  fs.appendFileSync(LOG, `${kind}\t${new Date().toISOString()}\t${String(what).replace(/\s+/g, ' ').slice(0, 120)}\n`)
  return true
}

const json = (route, status, value) => route.fulfill({ status, contentType: 'application/json', body: typeof value === 'string' ? value : JSON.stringify(value) })
const FAILS = {
  429: (route) => json(route, 429, { error: 'Too many requests.' }),
  500: (route) => json(route, 500, { error: 'failed' }),
  empty: (route) => json(route, 200, { reply: '', speech: '' }),
  broken: (route) => json(route, 200, '{"reply":"Focus on'),
  page: (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Sign in</title>' }),
}

/** `how` gives what the check wants right now, as for serve.mjs. */
export async function onLiveSite(context, how) {
  fs.mkdirSync(DIR, { recursive: true })
  await context.route('**/api/{gemini,tts}', async (route) => {
    const request = route.request()
    const body = request.postDataJSON() ?? {}
    const { gemini = 'ok', tts = 'ok', wait = 0, seconds = 0.2, answer } = how()
    if (wait) await new Promise((r) => setTimeout(r, wait))
    if (request.url().endsWith('/api/tts')) {
      if (tts === 'real') return pay('tts', body.text) ? route.continue() : json(route, 503, { error: 'no live calls left' })
      if (tts === '500') return json(route, 500, { error: 'failed' })
      const sound = tone(seconds)
      return route.fulfill(body.stream ? { contentType: 'audio/l16; rate=24000', body: sound } : { contentType: 'audio/wav', body: wav(sound) })
    }
    if (gemini === 'say') return json(route, 200, answer)
    if (FAILS[gemini]) return FAILS[gemini](route)
    const asked = JSON.stringify([body.text, (body.history ?? []).filter((turn) => turn.role === 'user').map((turn) => turn.text)])
    const file = path.join(DIR, `${crypto.createHash('sha1').update(asked).digest('hex').slice(0, 16)}.json`)
    if (gemini !== 'again' && fs.existsSync(file)) return json(route, 200, JSON.parse(fs.readFileSync(file, 'utf8')).answer)
    if (!pay('gemini', body.text)) return json(route, 503, { error: 'no live calls left' })
    context.waitForEvent('response', { predicate: (response) => response.request() === request, timeout: 30_000 }).then(async (response) => {
      const answer = await response.json().catch(() => null)
      fs.appendFileSync(path.join(DIR, 'answers.jsonl'), `${JSON.stringify({ text: body.text, status: response.status(), ms: Math.round(request.timing().responseEnd), context: body.context, answer })}\n`)
      if (response.ok()) fs.writeFileSync(file, JSON.stringify({ text: body.text, answer }, null, 1))
    }).catch(() => {})
    return route.continue()
  })
}
