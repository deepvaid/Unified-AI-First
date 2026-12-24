/**
 * What Da Vinci does when it is used the way people use it: pressed twice, typed over, refreshed, changed halfway.
 * Each case opens the app, does it, and lists what went wrong.
 *   --only=campaign    the cases whose name has that text
 *   --size=phone       another screen size
 */
import { arg } from '../lib.mjs'
import { ask, keep, launch, openPage, pathFor, pool, store, SURFACES, visit } from './lib.mjs'

const only = arg('only', '')
const size = arg('size', 'desktop')

const sounding = (page) => page.evaluate(() => window.__voice.sounding())
const listening = (page) => page.evaluate(() => !!window.__voice.active)
async function until(look, most = 6000) {
  const from = Date.now()
  while (Date.now() - from < most) {
    if (await look()) return true
    await new Promise((r) => setTimeout(r, 40))
  }
  return false
}
const thread = (page) => store(page, 'copilot', (s) => s.messages.map((m) => ({ role: m.role, text: m.text })))
const drafts = (page) => store(page, 'campaigns', (s) => s.campaigns.filter((c) => c.status === 'Draft').map((c) => ({ id: c.id, name: c.name, to: c.listName, subject: c.config?.subject })))
const focused = (page) => page.evaluate(() => (document.activeElement === document.body ? 'nothing' : (document.activeElement.getAttribute('aria-label') ?? document.activeElement.className ?? document.activeElement.tagName)))
/** Watches for a moment with the microphone open while a voice sounds. */
const watchOverlap = (page) => page.evaluate(() => {
  window.__overlap = 0
  setInterval(() => { if (window.__voice.active && window.__voice.sounding() > 0) window.__overlap += 1 }, 20)
})
const overlap = (page) => page.evaluate(() => window.__overlap)

async function drawer(page, on = pathFor.page()) {
  await visit(page, on)
  await SURFACES.drawer.open(page)
}
const press = (page, name, scope = '.copilot-drawer') => page.locator(scope).getByRole('button', { name }).last().click()
const settle = (page, ms = 500) => page.waitForTimeout(ms)
const enter = async (page, box, text) => { await page.fill(box, text); await page.press(box, 'Enter') }

const CASES = {
  // ── The voice page ──
  'voice: End conversation while it thinks': async (page, bad) => {
    page.behave({ seconds: 2, wait: 1500 })
    await visit(page, pathFor.voice())
    if (!(await until(() => listening(page), 12_000))) return bad('does not listen after the greeting')
    await page.evaluate(() => window.__voice.say("How's revenue this week?"))
    await until(async () => (await page.getAttribute('.dvx', 'data-orb-state')) === 'thinking')
    await page.getByRole('button', { name: 'End conversation' }).last().click()
    await settle(page, 700) // the closing chime
    if (await until(async () => (await sounding(page)) > 0, 3500)) bad('the answer is spoken after the conversation was ended')
    if (!(await thread(page)).some((m) => m.role === 'assistant' && /revenue/i.test(m.text))) bad('the answer never landed')
  },
  'voice: the round button while an answer is spoken': async (page, bad) => {
    page.behave({ seconds: 3 })
    await visit(page, pathFor.voice())
    await until(() => listening(page), 12_000)
    await page.getByRole('button', { name: 'End conversation' }).last().click()
    await settle(page, 900)
    await watchOverlap(page)
    await enter(page, '.dvx__input', "How's revenue this week?")
    if (!(await until(async () => (await sounding(page)) > 0))) return bad('the answer is not heard')
    await settle(page, 400)
    if (!(await page.getByRole('button', { name: 'Interrupt' }).count())) bad('no Interrupt for an answer to a typed question')
    await page.locator('.dvx__centermic').click()
    if (!(await until(() => listening(page)))) bad('does not listen')
    await settle(page, 300)
    if ((await overlap(page)) > 2) bad('the microphone is open while Da Vinci speaks')
  },
  'voice: two messages in a row': async (page, bad) => {
    page.behave({ seconds: 2 })
    await visit(page, pathFor.voice())
    await until(() => listening(page), 12_000)
    await watchOverlap(page)
    await enter(page, '.dvx__input', "How's revenue this week?")
    await settle(page, 60)
    await enter(page, '.dvx__input', 'Build a VIP segment')
    await until(async () => (await thread(page)).filter((m) => m.role === 'assistant').length >= 2, 9000)
    const words = (await thread(page)).filter((m) => m.role === 'assistant').map((m) => m.text).join(' ')
    if (!/revenue/i.test(words) || !/segment|VIP/.test(words)) bad('one of the two questions has no answer')
    await until(() => listening(page), 9000)
    if ((await overlap(page)) > 2) bad('the microphone is open while Da Vinci speaks')
  },
  'voice: voice off does not close the microphone': async (page, bad) => {
    await visit(page, pathFor.voice())
    await until(() => listening(page), 12_000)
    await page.locator('.dvx').getByRole('button', { name: /voice (?:on|off)/i }).first().click()
    await until(() => listening(page))
    await page.evaluate(() => window.__voice.say("How's revenue this week?"))
    await until(async () => (await thread(page)).some((m) => m.role === 'assistant'))
    const from = Date.now()
    if (!(await until(() => listening(page), 9000))) return bad('does not listen again')
    if (Date.now() - from > 1500) bad(`listens again only after ${Date.now() - from} ms`)
  },
  'voice: "Not you?" is a new conversation for someone else': async (page, bad) => {
    await visit(page, pathFor.voice())
    await until(() => listening(page), 12_000)
    await ask(page, 'voice', "How's revenue this week?")
    await page.getByRole('button', { name: 'Not you?' }).click()
    await page.locator('input').first().fill('Mia')
    await page.getByRole('button', { name: /Talk to Da Vinci/ }).click()
    await settle(page, 700)
    if ((await thread(page)).some((m) => m.role === 'user')) bad('the last person’s conversation is shown as theirs')
  },
  'voice: the keyboard keeps its place': async (page, bad) => {
    await visit(page, pathFor.voice())
    await until(() => listening(page), 12_000)
    await page.keyboard.press('Tab')
    await page.getByRole('button', { name: 'End conversation' }).last().focus()
    await page.keyboard.press('Enter')
    await settle(page)
    if ((await focused(page)) === 'nothing') bad('focus is lost after End conversation')
  },
  // ── The conversation ──
  'thread: a quick reply pressed twice counts once': async (page, bad) => {
    await drawer(page)
    await ask(page, 'drawer', 'Run a campaign')
    const chip = page.locator('.copilot-drawer').getByRole('button', { name: 'Promote an offer' }).last()
    await chip.dblclick({ timeout: 3000 }).catch(() => {})
    await settle(page, 900)
    if ((await thread(page)).filter((m) => m.role === 'user' && m.text === 'Promote an offer').length !== 1) bad('it was sent twice')
  },
  'thread: replies to a question that is over are gone': async (page, bad) => {
    await drawer(page)
    await ask(page, 'drawer', 'Run a campaign')
    await ask(page, 'drawer', 'Promote an offer')
    if (await page.locator('.copilot-drawer').getByRole('button', { name: 'Announce something' }).count()) bad('the first question’s replies can still be pressed')
  },
  'thread: Stop says it stopped': async (page, bad) => {
    page.behave({ wait: 4000 })
    await drawer(page)
    await enter(page, SURFACES.drawer.box, 'What needs my attention today?')
    await settle(page, 300)
    await page.locator('.copilot-drawer').getByRole('button', { name: /stop/i }).first().click()
    await settle(page)
    if (!/^Stopped/.test((await thread(page)).at(-1).text)) bad('nothing on screen says it was stopped')
  },
  'thread: a long web address wraps': async (page, bad) => {
    await drawer(page)
    await ask(page, 'drawer', `How's revenue this week? https://example.com/${'a'.repeat(180)}`)
    const wide = await page.evaluate(() => { const body = document.querySelector('.copilot-drawer .dv-panel__body'); return body.scrollWidth - body.clientWidth })
    if (wide > 1) bad(`the conversation scrolls sideways by ${wide}px`)
  },
  'thread: an answer shows from its first line': async (page, bad) => {
    await drawer(page)
    await ask(page, 'drawer', "How's revenue this week?")
    await settle(page, 900)
    const at = await page.evaluate(() => {
      const body = document.querySelector('.copilot-drawer .dv-panel__body').getBoundingClientRect()
      const line = [...document.querySelectorAll('.copilot-drawer .dv-msg-bot__intro')].at(-1).getBoundingClientRect()
      return line.top - body.top
    })
    if (at < -1) bad(`its sentence is ${Math.round(-at)}px above the visible part`)
  },
  // ── A campaign ──
  'campaign: a request for something else makes no draft': async (page, bad) => {
    for (const said of ['No, do not draft it', 'I am not ready yet', 'Create a coupon for the sale', 'Draft a summer sale campaign for Newsletter Subscribers']) {
      await drawer(page)
      const before = (await drafts(page)).length
      await ask(page, 'drawer', 'Draft a Black Friday campaign for my VIP customers')
      await ask(page, 'drawer', said)
      if ((await drafts(page)).length !== before) bad(`“${said}” created a draft`)
    }
  },
  'campaign: a card acts on the campaign it shows': async (page, bad) => {
    await drawer(page)
    await ask(page, 'drawer', 'Draft a flash sale campaign for my VIP customers')
    await ask(page, 'drawer', 'Draft a Black Friday campaign for Newsletter Subscribers')
    const before = new Set((await drafts(page)).map((d) => d.id))
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Continue with a draft' }).first().click()
    await settle(page)
    const [made] = (await drafts(page)).filter((d) => !before.has(d.id))
    if (!made || !/VIP/.test(made.to)) bad(`the first card made: ${JSON.stringify(made)}`)
  },
  'campaign: Change brief changes the draft': async (page, bad) => {
    await drawer(page)
    await ask(page, 'drawer', 'Draft a Black Friday campaign for my VIP customers')
    const before = new Set((await drafts(page)).map((d) => d.id))
    await press(page, 'Continue with a draft')
    await settle(page)
    await press(page, 'Change brief')
    await settle(page)
    await ask(page, 'drawer', 'Announce our new store in Austin')
    await ask(page, 'drawer', 'Newsletter Subscribers')
    await press(page, 'Continue with a draft')
    await settle(page)
    const made = (await drafts(page)).filter((d) => !before.has(d.id))
    if (made.length !== 1) bad(`${made.length} drafts were made`)
    if (made.some((d) => !/Newsletter/.test(d.to) || /Black Friday/.test(d.name))) bad(`the draft is still ${JSON.stringify(made)}`)
  },
  'campaign: its buttons work after a refresh': async (page, bad) => {
    await visit(page, pathFor.full())
    await ask(page, 'full', 'Draft a clearance campaign for my VIP customers')
    await settle(page, 700)
    await page.reload()
    await page.waitForSelector('.davinci-copilot .dv-msg-bot')
    const go = page.locator('.davinci-copilot').getByRole('button', { name: 'Continue with a draft' })
    if (!(await go.count())) return bad('the readiness card has no button left')
    await go.last().click()
    await settle(page)
    if (!/draft is ready/.test((await thread(page)).at(-1).text)) bad('Continue with a draft does nothing')
    await page.locator('.davinci-copilot').getByRole('button', { name: 'Review editable draft' }).last().click()
    if (!(await until(() => page.url().includes('source=davinci')))) bad('Review editable draft opens nothing')
  },
  // ── A product draft ──
  'product: a second draft starts clean': async (page, bad) => {
    await drawer(page, `/commerce/${2000290}/products`)
    await enter(page, SURFACES.drawer.box, 'Add a men’s trail running shoe with sizes, by Northlane, $129')
    await page.getByRole('button', { name: /Apply/ }).last().click({ timeout: 9000 })
    await page.waitForURL(/products\/new/)
    await settle(page, 900)
    await enter(page, SURFACES.drawer.box, 'Create a ceramic mug called Aurora Mug')
    await until(() => page.evaluate(() => /Aurora Mug/.test([...document.querySelectorAll('.copilot-drawer .dv-msg-bot')].at(-1)?.innerText ?? '')), 6000)
    await page.locator('.copilot-drawer').getByRole('button', { name: /Apply/ }).last().click()
    await settle(page, 900)
    const form = await page.evaluate(() => {
      const step = [...document.querySelectorAll('*')].find((el) => el.__vueParentComponent?.type?.__name === 'ProductWizard')
      let at = step?.__vueParentComponent
      while (at && at.type?.__name !== 'ProductWizard') at = at.parent
      const s = at?.setupState
      return s && { title: s.title, brand: s.brand, options: s.options?.length ?? 0, price: s.defaultVariant?.price }
    })
    if (!form) return bad('the form was not found')
    if (form.title !== 'Aurora Mug') bad(`the title is ${form.title}`)
    if (form.brand || form.options || Number(form.price)) bad(`the shoe’s details are left: ${JSON.stringify(form)}`)
  },
  'product: a question while drafting is answered': async (page, bad) => {
    await drawer(page, `/commerce/${2000290}/products`)
    await enter(page, SURFACES.drawer.box, 'Create a commuter helmet called Halo Lite, $79')
    await until(() => page.evaluate(() => /Halo Lite/.test([...document.querySelectorAll('.copilot-drawer .dv-msg-bot')].at(-1)?.innerText ?? '')), 6000)
    const { answers } = await ask(page, 'drawer', 'Take me to orders')
    if (/draft for Halo/i.test(answers.map((m) => m.text).join(' '))) bad('it answers with another product draft')
  },
}

const names = Object.keys(CASES).filter((name) => name.includes(only))
const browser = await launch()
const report = {}
await pool(names, 4, async (name) => {
  const problems = []
  let page
  try {
    page = await openPage(browser, { size, voice: {} })
    await CASES[name](page, (what) => problems.push(what))
    problems.push(...page.heard.map((line) => `console: ${line}`))
  } catch (error) {
    problems.push(`stopped: ${String(error.message ?? error).split('\n')[0]}`)
  }
  await page?.context().close()
  report[name] = problems
  console.log(problems.length ? `✖ ${name}\n${problems.map((p) => `    ${p}`).join('\n')}` : `✔ ${name}`)
})
await browser.close()
keep(`behaviours-${size}`, report)
const wrong = Object.values(report).filter((list) => list.length).length
console.log(`\nbehaviours, ${size}: ${names.length - wrong} of ${names.length} as expected`)
process.exitCode = wrong ? 1 : 0
