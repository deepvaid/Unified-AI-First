/**
 * Shared by the Da Vinci checks. They run against serve.mjs, which replays the advisor's recorded
 * answers and plays quiet sound for the voice:
 *   node scripts/bug-hunt/davinci/serve.mjs --dist=dist --port=5296
 *   node scripts/bug-hunt/davinci/prompts.mjs --base=http://127.0.0.1:5296
 * or against a deployed site, whose own advisor then answers (live.mjs): --base=https://…
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'
import { ROOT, arg } from '../lib.mjs'
import { onLiveSite } from './live.mjs'
import { PROMPT_NOW } from '../../../tests/davinci/promptSet.ts'

export const BASE = arg('base', 'http://127.0.0.1:5296')
export const OUT = process.env.DAVINCI_RESULTS ?? path.join(ROOT, 'output/bug-hunt/davinci/results')
export const MAIN = '2000290'
export const SIZES = { desktop: { width: 1440, height: 900 }, tablet: { width: 820, height: 1180, touch: true }, phone: { width: 390, height: 844, touch: true } }
export const pathFor = {
  dashboard: (account = MAIN) => `/accounts/${account}/dashboard`,
  orders: (account = MAIN) => `/commerce/${account}/orders`,
  page: (account = MAIN) => `/accounts/${account}/contacts`,
  full: (account = MAIN) => `/accounts/${account}/da-vinci/copilot`,
  voice: (account = MAIN) => `/accounts/${account}/da-vinci/experience`,
}

/**
 * Runs in the page before the app: a microphone, speech recognition and speech synthesis that do what the
 * check says (`window.__voice`), and a record of what is really sounding.
 */
function standIns({ mic = 'allowed', recognition = true, held = false }) {
  const voice = (window.__voice = {
    mic, sessions: [], log: [], active: null, spoken: [],
    note(what) { this.log.push([Math.round(performance.now()), what]) },
    /** Someone says something: words as they come, then the final text. */
    say(text) {
      const s = this.active
      if (!s) return false
      const send = (words, isFinal) => s.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: words }], { isFinal })] })
      send(text.split(' ').slice(0, 2).join(' '), false)
      setTimeout(() => { if (this.active === s) send(text, true) }, 60)
      return true
    },
    silence() { this.active?.__finish('no-speech') },
    fail(code) { this.active?.__finish(code) },
  })
  class Recognition {
    start() {
      if (this.__on) throw new DOMException('already started', 'InvalidStateError')
      this.__on = true
      voice.sessions.push(performance.now())
      voice.note('start')
      const refuse = { refused: 'not-allowed', missing: 'audio-capture', offline: 'network' }[voice.mic]
      setTimeout(() => {
        if (!this.__on) return
        if (refuse) return this.__finish(refuse)
        if (voice.mic === 'cut') return this.__finish('aborted')
        voice.active = this
        this.onstart?.({}); this.onaudiostart?.({})
      }, 15)
    }
    __finish(error) {
      if (!this.__on) return
      this.__on = false
      if (voice.active === this) voice.active = null
      voice.note(`end ${error ?? ''}`)
      if (error) this.onerror?.({ error, message: '' })
      this.onend?.({})
    }
    stop() { voice.note('stop'); setTimeout(() => this.__finish(), 10) }
    abort() { voice.note('abort'); setTimeout(() => this.__finish('aborted'), 10) }
  }
  if (recognition) { window.SpeechRecognition = Recognition; window.webkitSpeechRecognition = Recognition } else { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined }); Object.defineProperty(window, 'SpeechRecognition', { value: undefined }) }

  // The browser's own voice: says each line in a moment, and remembers it.
  const backup = {
    speaking: false, pending: false, paused: false, __now: null,
    getVoices: () => [{ name: 'Daniel', lang: 'en-GB', localService: true, default: true, voiceURI: 'Daniel' }],
    speak(line) {
      if (line.text.trim()) voice.spoken.push(line.text)
      this.speaking = true; this.__now = line
      setTimeout(() => { if (this.__now === line) line.onstart?.({}) }, 5)
      setTimeout(() => { if (this.__now === line) { this.speaking = false; this.__now = null; line.onend?.({}) } }, line.text.trim() ? 1500 : 10)
    },
    cancel() { const line = this.__now; this.speaking = false; this.__now = null; line?.onerror?.({ error: 'canceled' }) },
    resume() {}, pause() {}, addEventListener() {}, removeEventListener() {},
  }
  Object.defineProperty(window, 'speechSynthesis', { value: backup, configurable: true })
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text } }

  // A browser that has never met the page holds sound back until a tap or a key press.
  if (held) {
    let allowed = false
    const { resume } = AudioContext.prototype
    const real = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'state').get
    for (const type of ['click', 'touchend', 'keydown']) window.addEventListener(type, (e) => { if (e.isTrusted) allowed = true }, true)
    Object.defineProperty(BaseAudioContext.prototype, 'state', { get() { return allowed ? real.call(this) : 'suspended' } })
    AudioContext.prototype.resume = function () { return allowed ? resume.call(this) : new Promise(() => {}) }
  }

  // What is sounding right now: every clip started and not yet stopped or ended.
  const sounding = new Set()
  const { start, stop } = AudioBufferSourceNode.prototype
  AudioBufferSourceNode.prototype.start = function (at = 0, ...rest) {
    if ((this.buffer?.length ?? 0) > 1) { sounding.add(this); this.addEventListener('ended', () => sounding.delete(this)) }
    return start.call(this, at, ...rest)
  }
  AudioBufferSourceNode.prototype.stop = function (...rest) { sounding.delete(this); if (!sounding.size) voice.quietAt = performance.now(); return stop.apply(this, rest) }
  // When something was last pressed: a busy page answers a check late, so it keeps the times itself.
  window.addEventListener('click', () => { voice.pressedAt = performance.now() }, true)
  voice.sounding = () => sounding.size + (backup.speaking && backup.__now?.text.trim() ? 1 : 0)

  if (navigator.mediaDevices) {
    navigator.mediaDevices.getUserMedia = async () => {
      if (voice.mic === 'refused') throw new DOMException('denied', 'NotAllowedError')
      if (voice.mic === 'missing') throw new DOMException('none', 'NotFoundError')
      const ctx = new AudioContext(); const out = ctx.createMediaStreamDestination()
      if (voice.mic !== 'silent') { const hum = ctx.createOscillator(); const low = ctx.createGain(); low.gain.value = 0.02; hum.connect(low).connect(out); hum.start() }
      return out.stream
    }
  }
}

/** `behave`: how the stand-in services answer (serve.mjs). Change it on the way with `page.behave(…)`. */
export async function openPage(browser, { size = 'desktop', theme = 'light', account = MAIN, now = PROMPT_NOW, timezoneId, behave = {}, voice = {}, storage = {}, firstVisit = false, reducedMotion = 'reduce', gesture = true } = {}) {
  const { width, height, touch = false } = SIZES[size]
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch && size === 'phone', reducedMotion, timezoneId, permissions: voice.mic === 'refused' ? [] : ['microphone', 'clipboard-read', 'clipboard-write'] })
  let how = behave
  if (/^https?:\/\/(?:127\.0\.0\.1|localhost)\b/.test(BASE)) await context.route('**/api/{gemini,tts}', (route) => route.continue({ headers: { ...route.request().headers(), 'x-dv': JSON.stringify(how) } }))
  else await onLiveSite(context, () => how)
  await context.route(/fonts\.(googleapis|gstatic)\.com|unsplash|picsum/, (route) => route.abort())
  await context.addInitScript((keep) => {
    try {
      for (const [key, value] of Object.entries(keep.local)) if (localStorage.getItem(key) === null) localStorage.setItem(key, value)
      for (const [key, value] of Object.entries(keep.tab)) if (sessionStorage.getItem(key) === null) sessionStorage.setItem(key, value)
    } catch { /* about:blank, or storage is blocked on purpose */ }
  }, {
    local: { 'app-theme-mode': theme, 'mp.activeAccountId': account, ...(firstVisit ? {} : { mp_demo_visitor_name: 'Ross' }), ...storage },
    tab: firstVisit ? {} : { mp_demo_start_chosen: '1', mp_demo_dashboard_tip_seen: '1' },
  })
  await context.addInitScript(standIns, voice)
  // The page's clock starts at `now` and runs. It must run: Vue skips a handler attached in the same
  // millisecond as the event, so with the clock stopped Escape and other shared keys do nothing.
  if (now) await context.addInitScript((from) => {
    const Real = Date
    const shift = from - Real.now()
    class Shifted extends Real {
      constructor(...parts) { if (parts.length) super(...parts); else super(Real.now() + shift) }
      static now() { return Real.now() + shift }
    }
    window.Date = Shifted
  }, now.getTime())
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  page.heard = []
  page.on('pageerror', (error) => page.heard.push(`uncaught: ${error.message.slice(0, 200)}`))
  page.on('console', (m) => { if ((m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) || m.text().includes('[Vue warn]')) page.heard.push(m.text().slice(0, 200)) })
  page.behave = (next) => { how = next }
  page.gesture = gesture
  return page
}

export const launch = (args = ['--autoplay-policy=no-user-gesture-required']) => chromium.launch({ channel: process.env.QA_BROWSER_CHANNEL ?? 'chrome', args })

/** Opens an address and waits for the app to be there. */
export async function visit(page, url) {
  await page.goto(BASE + url, { waitUntil: 'load' })
  await page.waitForFunction(() => document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia?._s.get('copilot') && document.querySelector('main, .dvx')?.innerText.length > 20)
}
export const store = (page, id, read, more) => page.evaluate(([id, read, more]) => {
  const { $pinia, $router } = document.querySelector('#app').__vue_app__.config.globalProperties
  return new Function('s', 'more', 'stores', 'router', `return (${read})(s, more, stores, router)`)($pinia._s.get(id), more, $pinia._s, $router)
}, [id, read.toString(), more])

/** The three places a conversation is held in: how to open each, and where its parts are. */
export const SURFACES = {
  drawer: { box: '.copilot-drawer .dv-composer__input', busy: '.copilot-drawer .dv-skeleton', newChat: '.copilot-drawer button[aria-label="Start a new chat"]', turn: '.copilot-drawer .dv-msg-bot', where: 'page', async open(page) { await store(page, 'copilot', (s) => s.open()); await page.waitForSelector('.copilot-drawer .dv-composer__input') } },
  full: { box: '.davinci-copilot .dv-composer__input', busy: '.davinci-copilot .dv-skeleton', newChat: '.davinci-copilot__newchat', turn: '.davinci-copilot .dv-msg-bot', where: 'full', open: async () => {} },
  voice: { box: '.dvx__input', busy: '.dvx[data-orb-state="thinking"]', newChat: '.dvx button[aria-label="Start a new chat"]', turn: '.dvx__turn--ai', where: 'voice', open: async () => {} },
}

/** Everything Da Vinci put in the thread since the last thing the merchant said, and what of it is on screen. */
const lastAnswer = (page, turn) => page.evaluate((turn) => {
  const { $pinia } = document.querySelector('#app').__vue_app__.config.globalProperties
  const all = JSON.parse(JSON.stringify($pinia._s.get('copilot').messages))
  const from = all.map((m) => m.role).lastIndexOf('user')
  const shown = [...document.querySelectorAll(turn)].map((el) => el.innerText.trim())
  const answers = all.slice(from + 1)
  return { answers, shown: shown.slice(shown.length - answers.length).join('\n') }
}, turn)

/** Types a message, sends it with Enter, and returns the finished answer. */
export async function ask(page, surface, text) {
  const { box, busy, turn } = SURFACES[surface]
  const before = await store(page, 'copilot', (s) => s.messages.length)
  await page.fill(box, text)
  await page.press(box, 'Enter')
  await page.waitForFunction(([before, busy]) => {
    const { messages } = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('copilot')
    return messages.length > before + 1 && messages.at(-1).role === 'assistant' && !document.querySelector(busy)
  }, [before, busy], { timeout: 20_000, polling: 60 })
  await page.waitForTimeout(80)
  return lastAnswer(page, turn)
}
export async function newChat(page, surface) {
  const button = page.locator(SURFACES[surface].newChat).first()
  if (await button.isVisible().catch(() => false)) await button.click()
  await page.waitForFunction(() => document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('copilot').messages.length === 0)
}

const STEPS = { 'Pick audience': 'campaign', 'Scan catalog tone': 'product', 'Query revenue': 'revenue', 'Scan contacts': 'segment', 'Match engine to page': 'engine', 'Match journey template': 'journey', 'Consult Da Vinci brain': 'advisor', 'Look it up': 'job' }
/** Which lane an answer came from, read off what it holds. */
export function laneOf(answers) {
  // The advisor's own words, whatever page or takeaway comes with them.
  if (answers.at(-1)?.toolSteps?.[0] === 'Consult Da Vinci brain') return 'advisor'
  // A figure of the Profit report comes with the button to the report.
  if (answers.at(-1)?.toolSteps?.[0] === 'Query revenue') return 'revenue'
  for (const m of [...answers].reverse()) {
    const parts = m.componentData ?? []
    const cards = parts.flatMap((p) => p.props.cards ?? [])
    if (cards.some((c) => c.type === 'place')) return 'place'
    if (cards.some((c) => c.type === 'tours')) return 'tour'
    if (cards.some((c) => c.type === 'job')) return 'job'
    if (parts.some((p) => p.type === 'widgetDraftSet')) return 'widget'
    if (parts.some((p) => p.type === 'campaignOnboarding')) return 'campaign'
    if (parts.some((p) => p.type.startsWith('catalog')) || cards.some((c) => c.type === 'content')) return 'product'
    const step = STEPS[m.toolSteps?.[0]]
    if (step) return step
    if (/who should (?:be in it|receive it)|this campaign achieve/i.test(m.text)) return /who should be in it/i.test(m.text) ? 'segment' : 'campaign'
    if (/what should the journey do|don’t have a template for/i.test(m.text)) return 'journey'
  }
  return 'advisor'
}
/** Every word of an answer: its text and what its cards say. */
export function wordsOf(answers) {
  const words = []
  const walk = (value) => { if (typeof value === 'string') words.push(value); else if (Array.isArray(value)) value.forEach(walk); else if (value && typeof value === 'object') for (const [key, inner] of Object.entries(value)) if (!/^(?:id|icon|type|routeName|severity|key|model|conversationId|dashboardId)$/.test(key)) walk(inner) }
  for (const m of answers) { words.push(m.text); for (const part of m.componentData ?? []) walk({ ...part.props, quickReplies: undefined }) }
  // The counts of Today are numbers: said as their row reads.
  for (const m of answers) for (const part of m.componentData ?? []) for (const card of part.props.cards ?? []) for (const row of card.type === 'today' ? card.props.rows : []) words.push(`${row.count.toLocaleString('en-US')} ${row.label}`)
  return words.join('\n')
}

export function keep(name, value) {
  fs.mkdirSync(OUT, { recursive: true })
  fs.writeFileSync(path.join(OUT, `${name}.json`), `${JSON.stringify(value, null, 1)}\n`)
}
/** Runs `work` over the items with a few pages of one browser. */
export async function pool(items, pages, work) {
  let next = 0
  await Promise.all(Array.from({ length: Math.min(pages, items.length) }, async (_, lane) => { while (next < items.length) await work(items[next++], lane) }))
}
