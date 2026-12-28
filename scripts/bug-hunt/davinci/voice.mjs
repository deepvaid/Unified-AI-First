/**
 * Puts Da Vinci's voice through every state it can meet, with a stand-in microphone and quiet sound (lib.mjs),
 * and measures what is heard, what is shown and what is listening.
 *   --only=interrupt   the states whose name has that text
 *   --size=phone       another screen size
 */
import { arg } from '../lib.mjs'
import { ask, keep, launch, openPage, pathFor, pool, store, SURFACES, visit } from './lib.mjs'

const only = arg('only', '')
const size = arg('size', 'desktop')

const sounding = (page) => page.evaluate(() => window.__voice.sounding())
const listening = (page) => page.evaluate(() => !!window.__voice.active)
const starts = (page) => page.evaluate(() => window.__voice.sessions.length)
const say = (page, text) => page.evaluate((words) => window.__voice.say(words), text)
/** Milliseconds until `look` is true, or null after `most`. */
async function until(page, look, most = 5000) {
  const from = Date.now()
  while (Date.now() - from < most) {
    if (await look(page)) return Date.now() - from
    await page.waitForTimeout(30)
  }
  return null
}
const quiet = async (page) => (await sounding(page)) === 0
const heard = async (page) => (await sounding(page)) > 0
const texts = (page) => store(page, 'copilot', (s) => s.messages.map((m) => `${m.role}: ${m.text}`))
const shown = (page, text) => page.getByText(text).first().isVisible().catch(() => false)
const live = async (page) => (await page.getAttribute('.dvx', 'data-live')) === 'true'

/** The voice page, greeted and listening. */
async function greeted(page, problems) {
  await visit(page, pathFor.voice())
  if ((await until(page, heard)) === null) problems.push('the greeting is not heard')
  if ((await until(page, listening, 8000)) === null) problems.push('does not listen after the greeting')
}
/** Asks aloud and waits until the answer is being spoken. */
async function answered(page, problems, question = "How's revenue this week?") {
  await say(page, question)
  if ((await until(page, heard, 8000)) === null) problems.push('the answer is not heard')
  await page.waitForTimeout(800) // well into it: the first instant is not when people interrupt
}

const STATES = {
  'greeting then listening': async (page, problems) => {
    await greeted(page, problems)
    if (!(await shown(page, /Listening/))) problems.push('does not show that it listens')
  },
  // The connection stalls on the small sound that opens the conversation: the greeting used to wait for it, however long.
  'the opening chime hangs': async (page, problems) => {
    await page.route('**/davinci/chime-open.wav', async (route) => { await new Promise((r) => setTimeout(r, 12_000)); await route.continue().catch(() => {}) })
    await visit(page, pathFor.voice())
    if ((await until(page, heard, 4000)) === null) problems.push('the greeting waits for the chime')
    if ((await until(page, listening, 8000)) === null) problems.push('does not listen after the greeting')
  },
  'a spoken question': async (page, problems) => {
    await greeted(page, problems)
    // Long enough to be looked at while it speaks, on a busy computer too.
    page.behave({ seconds: 3 })
    const before = await starts(page)
    await answered(page, problems)
    if (await listening(page)) problems.push('listens while it speaks')
    if (!(await texts(page)).some((t) => /assistant: Revenue is/.test(t))) problems.push('the answer is not in the thread')
    if ((await until(page, listening, 8000)) === null || (await starts(page)) <= before) problems.push('does not listen again after the answer')
  },
  'interrupt with the button': async (page, problems) => {
    await greeted(page, problems)
    page.behave({ seconds: 8 })
    await answered(page, problems)
    await page.getByRole('button', { name: 'Interrupt' }).last().click()
    const silent = await until(page, quiet, 2000)
    if (silent === null || silent > 300) problems.push(`still heard ${silent ?? 'over 2000'} ms after Interrupt`)
    const again = await until(page, listening, 3000)
    if (again === null || again > 800) problems.push(`listens ${again ?? 'never'} ms after Interrupt`)
  },
  'interrupt with the keyboard': async (page, problems) => {
    await greeted(page, problems)
    page.behave({ seconds: 8 })
    await answered(page, problems)
    // From the message box, where the keyboard is after typing a question.
    await page.locator('.dvx__input').focus()
    let presses = 0
    const onInterrupt = () => page.evaluate(() => /Interrupt/.test(document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.innerText ?? ''))
    while (presses < 40 && !(await onInterrupt())) { await page.keyboard.press('Shift+Tab'); presses++ }
    if (presses > 4) problems.push(`Interrupt is ${presses} presses of Shift+Tab from the message box`)
    await page.keyboard.press('Enter')
    if ((await until(page, quiet, 1000)) === null) problems.push('Enter on Interrupt does not stop it')
    if ((await until(page, listening, 2000)) === null) problems.push('does not listen after Interrupt')
  },
  'voice off while it speaks': async (page, problems) => {
    await greeted(page, problems)
    page.behave({ seconds: 8 })
    await answered(page, problems)
    await page.getByRole('button', { name: 'Turn voice off' }).click()
    const silent = await until(page, quiet, 3000)
    if (silent === null || silent > 300) problems.push(`still heard ${silent ?? 'over 3000'} ms after voice is turned off`)
  },
  'typing over a spoken answer': async (page, problems) => {
    await greeted(page, problems)
    page.behave({ seconds: 8 })
    await answered(page, problems)
    await page.fill('.dvx__input', 'Take me to orders')
    await page.press('.dvx__input', 'Enter')
    const silent = await until(page, quiet, 2000)
    if (silent === null || silent > 300) problems.push(`the old answer is heard for ${silent ?? 'over 2000'} ms after the next question`)
  },
  'a long silence': async (page, problems) => {
    await greeted(page, problems)
    for (let i = 0; i < 4; i++) {
      await page.waitForTimeout(1100)
      await page.evaluate(() => window.__voice.silence())
      if ((await until(page, listening, 1500)) === null) { problems.push(`stops listening after ${i + 1} silences`); break }
    }
    if (!(await live(page))) problems.push('the conversation ended by itself')
  },
  goodbye: async (page, problems) => {
    await greeted(page, problems)
    await say(page, "Thanks, that's all")
    if ((await until(page, async (p) => !(await live(p)), 6000)) === null) problems.push('the conversation goes on after a goodbye')
    await page.waitForTimeout(400)
    if (await listening(page)) problems.push('still listens after a goodbye')
    if (!(await texts(page)).some((t) => /Anytime/.test(t))) problems.push('says no goodbye')
  },
  'microphone refused': async (page, problems) => {
    await visit(page, pathFor.voice())
    if ((await until(page, (p) => shown(p, /Microphone access is blocked/), 8000)) === null) problems.push('does not say that the microphone is blocked')
    await ask(page, 'voice', "How's revenue this week?")
  },
  'no microphone': async (page, problems) => {
    await visit(page, pathFor.voice())
    if ((await until(page, (p) => shown(p, /No microphone was found/), 8000)) === null) problems.push('does not say that no microphone was found')
  },
  'speech service offline': async (page, problems) => {
    await visit(page, pathFor.voice())
    if ((await until(page, (p) => shown(p, /Voice is unavailable/), 8000)) === null) problems.push('does not say that voice is unavailable')
  },
  'a dead microphone': async (page, problems) => {
    await greeted(page, problems)
    if ((await until(page, (p) => shown(p, /can’t hear anything from/), 9000)) === null) problems.push('does not say that nothing is heard')
  },
  'cut off by another tab': async (page, problems) => {
    await visit(page, pathFor.voice())
    if ((await until(page, (p) => shown(p, /keeps being cut off/), 12000)) === null) problems.push('does not say why it stopped')
    const tries = await starts(page)
    if (tries > 6) problems.push(`started the microphone ${tries} times`)
  },
  'no voice input in this browser': async (page, problems) => {
    await visit(page, pathFor.voice())
    if ((await until(page, (p) => shown(p, /Voice input is not available/), 8000)) === null) problems.push('does not say that voice input is missing')
    await ask(page, 'voice', "How's revenue this week?")
  },
  'voice service failing': async (page, problems) => {
    await greeted(page, problems)
    page.behave({ tts: '500' })
    await say(page, "How's revenue this week?")
    if ((await until(page, (p) => p.evaluate(() => window.__voice.spoken.some((t) => /Revenue is/.test(t))), 6000)) === null) problems.push('the backup voice does not take over')
    if ((await until(page, listening, 8000)) === null) problems.push('does not listen again')
  },
  'voice service very slow': async (page, problems) => {
    await greeted(page, problems)
    page.behave({ wait: 15000 })
    await say(page, "How's revenue this week?")
    const first = await until(page, heard, 16000)
    if (first === null || first > 5000) problems.push(`silent for ${first ?? 'over 16000'} ms before the backup voice`)
    await until(page, listening, 9000)
    await say(page, 'Take me to orders')
    const second = await until(page, heard, 16000)
    if (second === null || second > 3000) problems.push(`the next answer is silent for ${second ?? 'over 16000'} ms as well`)
  },
  'voice stops halfway': async (page, problems) => {
    await greeted(page, problems)
    page.behave({ tts: 'stall', seconds: 4 })
    await answered(page, problems)
    if ((await until(page, listening, 11000)) === null) problems.push('never listens again after half an answer')
  },
  'leaving while it speaks': async (page, problems) => {
    await greeted(page, problems)
    page.behave({ seconds: 8 })
    await answered(page, problems)
    await page.getByRole('button', { name: 'Go to dashboard' }).click()
    await page.waitForURL(/dashboard/)
    await until(page, quiet, 2000)
    const silent = await page.evaluate(() => Math.round(window.__voice.quietAt - window.__voice.pressedAt))
    if (!(silent >= 0 && silent <= 300)) problems.push(`heard until ${silent} ms after leaving`)
    if (await listening(page)) problems.push('still listens after leaving')
  },
  'new chat while it thinks': async (page, problems) => {
    await greeted(page, problems)
    await ask(page, 'voice', 'Take me to orders')
    page.behave({ gemini: 'say', answer: { reply: 'Late answer.', speech: 'Late answer.' }, wait: 1500 })
    await page.fill('.dvx__input', 'How do I grow?')
    await page.press('.dvx__input', 'Enter')
    await page.waitForTimeout(500)
    await page.getByRole('button', { name: 'Start a new chat' }).click()
    await page.waitForTimeout(2200)
    if ((await texts(page)).length) problems.push(`the new chat holds ${(await texts(page)).join(' / ').slice(0, 80)}`)
  },
  'sound held back until a tap': async (page, problems) => {
    await visit(page, pathFor.voice())
    if ((await until(page, (p) => shown(p, /Sound is off/), 6000)) === null) problems.push('does not say that sound is off')
    if (await heard(page)) problems.push('sound plays before a tap')
    await page.mouse.click(SIZE.x, SIZE.y)
    if ((await until(page, heard, 4000)) === null) problems.push('the greeting is not heard after a tap')
    if ((await until(page, listening, 9000)) === null) problems.push('does not listen after the greeting')
  },
  'the name step': async (page, problems) => {
    await visit(page, pathFor.voice())
    await page.locator('input').first().fill('Sarah')
    await page.getByRole('button', { name: /Talk to Da Vinci/ }).click()
    if ((await until(page, heard, 5000)) === null) problems.push('the greeting is not heard')
    if (!(await shown(page, /Hi Sarah/))) problems.push('does not greet by name')
    if ((await until(page, listening, 9000)) === null) problems.push('does not listen after the greeting')
  },
  'dictation in the drawer': async (page, problems) => {
    await visit(page, pathFor.page())
    await SURFACES.drawer.open(page)
    page.behave({ seconds: 6 })
    await page.click('.copilot-drawer button[aria-label="Start voice input"]')
    await until(page, listening)
    await answered(page, problems)
    await page.click('.copilot-drawer button[aria-label="Close"]')
    const silent = await until(page, quiet, 2000)
    if (silent === null || silent > 400) problems.push(`still heard ${silent ?? 'over 2000'} ms after the drawer is closed`)
  },
  "the drawer's voice mode": async (page, problems) => {
    await visit(page, pathFor.page())
    await SURFACES.drawer.open(page)
    await page.click('.copilot-drawer button[aria-label="Switch to voice mode"]')
    for (const [question, part, wanted] of [
      ['Take me to orders', /Open Sales Orders|Open/, 'a button to the page'],
      ["How's revenue this week?", /Avg order value/i, 'the figures'],
      ['Build a VIP segment', /Save Segment|Open segments/i, 'the segment'],
      ['Draft a flash sale campaign for my VIP customers', /Continue with a draft/, 'the campaign check'],
    ]) {
      const count = (await texts(page)).length
      await page.click('.dv-orbit-micbar__mic')
      if ((await until(page, listening, 3000)) === null) { problems.push(`does not listen for "${question}"`); break }
      await say(page, question)
      await until(page, async (p) => (await texts(p)).length > count + 1, 6000)
      await page.waitForTimeout(500)
      const words = await page.locator('.dv-orbit').innerText()
      if (!part.test(words)) problems.push(`"${question}" does not show ${wanted}`)
    }
  },
}
const NEEDS = {
  'microphone refused': { voice: { mic: 'refused' } }, 'no microphone': { voice: { mic: 'missing' } }, 'speech service offline': { voice: { mic: 'offline' } },
  'a dead microphone': { voice: { mic: 'silent' } }, 'cut off by another tab': { voice: { mic: 'cut' } }, 'no voice input in this browser': { voice: { recognition: false } },
  'the name step': { firstVisit: true }, 'sound held back until a tap': { voice: { held: true } },
}
const SIZE = size === 'phone' ? { x: 195, y: 90 } : { x: 700, y: 130 }

const open = await launch()
const results = {}
const started = Date.now()
await pool(Object.keys(STATES).filter((name) => name.includes(only)), 5, async (name) => {
  const page = await openPage(open, { size, behave: { seconds: 0.4 }, ...NEEDS[name] })
  const problems = []
  try { await STATES[name](page, problems) } catch (error) { problems.push(`the check failed: ${error.message.split('\n')[0]}`) }
  if (problems.length) await page.screenshot({ path: `${process.env.DAVINCI_SHOTS ?? '/tmp'}/voice-${size}-${name.replace(/[^a-z]+/gi, '-')}.png` }).catch(() => {})
  results[name] = [...problems, ...page.heard.map((line) => `console: ${line}`)]
  await page.context().close()
})
await open.close()
keep(`voice-${size}`, results)
const bad = Object.entries(results).filter(([, problems]) => problems.length)
console.log(`voice at ${size}: ${Object.keys(results).length} states in ${Math.round((Date.now() - started) / 1000)}s, ${bad.length} to look at`)
for (const [name, problems] of bad) console.log(`  ${name}: ${problems.join('; ').slice(0, 260)}`)
