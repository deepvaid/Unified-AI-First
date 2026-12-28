/**
 * What Da Vinci does when it is used the way people use it: pressed twice, typed over, refreshed, changed halfway.
 * Each case opens the app, does it, and lists what went wrong.
 *   --only=campaign    the cases whose name has that text
 *   --size=phone       another screen size
 */
import { arg } from '../lib.mjs'
import { ask, keep, launch, openPage, pathFor, pool, store, SURFACES, visit, wordsOf } from './lib.mjs'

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
/** To another page inside the app, as a link does: the conversation comes along. */
const go = async (page, path) => { await page.evaluate((to) => document.querySelector('#app').__vue_app__.config.globalProperties.$router.push(to), path); await page.waitForTimeout(1200) }
const enter = async (page, box, text) => { await page.fill(box, text); await page.press(box, 'Enter') }

/** Orders still to send, the newest first. */
const waiting = (page, count) => store(page, 'commerce', (s, n) => s.orders.filter((o) => s.isToSend(o) && !o.companyId && !o.trackingNumber).slice(0, n).map((o) => ({ id: o.id, number: o.orderNumber, customer: o.customer.name })), count)
const toSend = (page) => store(page, 'commerce', (s) => s.orders.filter(s.isToSend).length)
const shipment = (page, id) => store(page, 'commerce', (s, id) => { const o = s.orders.find((x) => x.id === id); const shown = s.shownFulfillmentOf(o); return { status: shown.status, carrier: shown.tracking?.courier, tracking: shown.tracking?.number, entries: o.timeline.length, last: o.timeline.at(-1)?.text } }, id)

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
    await enter(page, SURFACES.drawer.box, 'How many journeys are running?')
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
  // ── Moving about ──
  'ways: on a phone the page opened is the page shown': async (page, bad) => {
    await drawer(page)
    await ask(page, 'drawer', 'Take me to orders')
    await press(page, 'Open Sales Orders')
    await page.waitForURL(/orders/)
    await settle(page, 600)
    const covered = await page.evaluate(() => { const h = document.querySelector('main h1')?.getBoundingClientRect(); const el = h && document.elementFromPoint(h.left + 4, h.top + h.height / 2); return !el || !!el.closest('.copilot-drawer') })
    if (covered) bad('the page is hidden behind the panel')
  },
  'ways: Escape closes the history, not the drawer': async (page, bad) => {
    await drawer(page)
    await ask(page, 'drawer', 'Take me to orders')
    await press(page, 'Conversation history')
    await settle(page)
    await page.keyboard.press('Escape')
    await settle(page)
    if (!(await store(page, 'copilot', (s) => s.isOpen))) bad('the whole drawer closed')
  },
  'ways: a question of Da Vinci’s is answered after a refresh': async (page, bad) => {
    await visit(page, pathFor.full())
    await ask(page, 'full', 'Create a segment')
    await settle(page, 700)
    await page.reload()
    await page.waitForSelector('.davinci-copilot .dv-msg-bot')
    const { answers } = await ask(page, 'full', 'customers who spent over $500 in the last 30 days')
    if (!/drafted|segment/i.test(answers.map((m) => m.text).join(' ')) || /advisor/i.test(answers.map((m) => m.text).join(' '))) bad(`it was not understood: ${answers.at(-1)?.text}`)
  },
  'ways: an answer after New chat is in the history': async (page, bad) => {
    page.behave({ wait: 1200 })
    await drawer(page)
    await enter(page, SURFACES.drawer.box, 'How many journeys are running?')
    await settle(page, 200)
    await page.locator('.copilot-drawer button[aria-label="Start a new chat"]').click()
    await settle(page, 3200)
    if ((await thread(page)).length) bad('it landed in the new chat')
    const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('davinci-history-v3:2000290') ?? '[]')[0]?.messages.map((m) => m.role))
    if (!kept?.includes('assistant')) bad(`the question has no answer in the history: ${kept}`)
  },
  // ── When something fails ──
  'failure: offline, a chart never throws the page away': async (page, bad) => {
    await drawer(page, '/commerce/2000290/products/1001/edit')
    await page.locator('main input').first().fill('My unsaved title')
    page.expected = /dynamically imported module/ // the file of the chart, which cannot be fetched
    await page.context().setOffline(true)
    await ask(page, 'drawer', "How's revenue this week?")
    await settle(page, 2500)
    const kept = await page.evaluate(() => document.querySelector('main input')?.value).catch(() => null)
    if (kept !== 'My unsaved title') return bad(`the page is gone, and what was typed with it: ${kept}`)
    if (!/chart couldn’t be drawn/.test(await page.locator('.copilot-drawer').innerText())) bad('nothing says that the chart is missing')
    await page.context().setOffline(false)
  },
  'failure: the advisor can be asked again': async (page, bad) => {
    page.behave({ gemini: '500' })
    await drawer(page)
    await ask(page, 'drawer', 'How many journeys are running?')
    page.behave({})
    const again = page.locator('.copilot-drawer').getByRole('button', { name: 'Try again' })
    if (!(await again.count())) return bad('no Try again')
    const before = (await thread(page)).length
    await again.last().click()
    await until(async () => (await thread(page)).length >= before + 2, 9000)
    if ((await thread(page)).filter((m) => m.text === 'How many journeys are running?').length !== 2) bad('it does not ask the question again')
  },
  'failure: a damaged conversation still opens': async (page, bad) => {
    await visit(page, pathFor.page())
    await page.evaluate(() => localStorage.setItem('davinci-history-v3:2000290', JSON.stringify([{ id: 'c_x', title: 'Broken', icon: 'sparkles', createdAt: Date.now(), updatedAt: Date.now(), draftedCount: 0, addedCount: 0, questions: 1, messages: [{ id: 'u', role: 'user', text: 'Hello' }, { id: 'a', role: 'assistant', text: 'Hi', componentData: [{ type: 'widgetDraftSet', props: {} }] }] }])))
    await visit(page, `${pathFor.full()}/c_x`)
    await settle(page, 800)
    if (!(await page.locator('.davinci-copilot .dv-composer__input').count())) bad('no message box')
    if (!/Hello/.test(await page.locator('.davinci-copilot').innerText())) bad('its words are not shown')
  },
  'failure: an answer can be read in a window with little height': async (page, bad) => {
    await page.setViewportSize({ width: 720, height: 450 })
    for (const [surface, path, turn] of [['voice', pathFor.voice(), '.dvx__turn--ai .dvx__msg'], ['full', pathFor.full(), '.davinci-copilot .dv-msg-bot__intro']]) {
      await visit(page, path)
      await ask(page, surface, "How's revenue this week?")
      await settle(page, 1200)
      const seen = await page.evaluate((turn) => { const r = [...document.querySelectorAll(turn)].at(-1).getBoundingClientRect(); const el = document.elementFromPoint(r.left + 6, r.top + 8); return !!el?.closest(turn) }, turn)
      if (!seen) bad(`${surface}: the answer is not in sight`)
    }
  },
  // ── Jobs ──
  'jobs: a coupon is made on Confirm, as the card says, and Undo takes it back': async (page, bad) => {
    const coupons = () => store(page, 'commerce', (s) => s.promotions.map((c) => ({ id: c.id, code: c.code, value: c.value, type: c.discountType, from: c.startDate, to: c.endDate, status: c.status })))
    await drawer(page)
    const before = await coupons()
    await ask(page, 'drawer', 'Create a coupon, 20% off until Sunday')
    if ((await coupons()).length !== before.length) bad('it was created before anyone confirmed it')
    const card = await page.locator('.copilot-drawer .dv-job-card').last().innerText()
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Create coupon' }).last().dblclick()
    await settle(page)
    const made = (await coupons()).filter((c) => !before.some((b) => b.id === c.id))
    if (made.length !== 1) return bad(`${made.length} coupons were made`)
    if (!card.includes(made[0].code) || made[0].value !== 20 || !made[0].to?.startsWith('2026-12-27')) bad(`the card says one thing and the coupon another: ${JSON.stringify(made[0])}`)
    await settle(page, 500)
    await press(page, 'Undo')
    await settle(page)
    if ((await coupons()).length !== before.length) bad('Undo leaves it there')
  },
  'jobs: a refund is only prepared, and filled in on the order’s page': async (page, bad) => {
    await drawer(page)
    const order = await store(page, 'commerce', (s) => { const o = s.orders.find((o) => o.paymentStatus === 'Paid' && o.channelType !== 'offline_store' && o.status !== 'Cancelled'); return { id: o.id, number: o.orderNumber, total: o.total } })
    await ask(page, 'drawer', `Refund order ${order.number}`)
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Review the refund' }).last().click()
    await page.waitForURL(/orders\/\d+/)
    await settle(page, 1200)
    const filled = await page.evaluate(() => [...document.querySelectorAll('.v-navigation-drawer--active:not(.copilot-drawer) input')].map((el) => el.value))
    if (!filled.some((v) => Number(v.replace(/,/g, '')) === Number(order.total))) bad(`the form does not hold ${order.total}: ${filled.join(' | ')}`)
    if ((await store(page, 'commerce', (s, id) => s.orders.find((o) => o.id === id).paymentStatus, order.id)) !== 'Paid') bad('it was refunded without anyone confirming it')
  },
  'jobs: without the right role nothing is offered': async (page, bad) => {
    await drawer(page)
    await store(page, 'rbac', (s) => { const viewer = s.users.find((u) => !s.effectivePermissions(u.id).has('commerce.orders.manage') && !s.effectivePermissions(u.id).has('commerce.products.edit') && !s.effectivePermissions(u.id).has('commerce.fulfillment.manage')); if (viewer) s.currentUserId = viewer.id; return viewer?.id })
    for (const said of ['Refund my last order', 'Create a coupon, 20% off', 'Mark order 128874 as shipped']) {
      const { answers } = await ask(page, 'drawer', said)
      if (!/your role can’t/i.test(answers.map((m) => m.text).join(' '))) bad(`“${said}”: ${answers.at(-1).text.slice(0, 90)}`)
    }
  },
  'jobs: an order is marked as shipped on the button, as the card says, and Undo takes it back': async (page, bad) => {
    await drawer(page)
    const [order] = await waiting(page, 1)
    const before = await shipment(page, order.id)
    await ask(page, 'drawer', `Mark order ${order.number} as shipped with UPS, tracking 1Z999AA10123456784`)
    if (JSON.stringify(await shipment(page, order.id)) !== JSON.stringify(before)) bad('it was marked before anyone pressed the button')
    const card = await page.locator('.copilot-drawer .dv-job-card').last().innerText()
    for (const word of [order.number, order.customer, 'UPS', '1Z999AA10123456784']) if (!card.includes(word)) bad(`the card does not show ${word}`)
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Mark as shipped' }).last().dblclick()
    await settle(page)
    const sent = await shipment(page, order.id)
    if (sent.status !== 'Shipped' || sent.tracking !== '1Z999AA10123456784' || sent.carrier !== 'UPS') bad(`the order says ${JSON.stringify(sent)}`)
    if (sent.entries !== before.entries + 1 || !/Da Vinci for /.test(sent.last)) bad(`its history says “${sent.last}”`)
    await settle(page, 500)
    await press(page, 'Undo')
    await settle(page)
    if (JSON.stringify(await shipment(page, order.id)) !== JSON.stringify(before)) bad('Undo does not bring it back')
  },
  'jobs: several orders are marked, and are still shipped after a refresh': async (page, bad) => {
    await drawer(page)
    const orders = await waiting(page, 3)
    const count = await toSend(page)
    await ask(page, 'drawer', `Mark orders ${orders.map((o) => o.number).join(', ')} as shipped`)
    await press(page, 'Mark 3 as shipped')
    await settle(page, 700)
    if ((await toSend(page)) !== count - 3) bad(`${count} were to send, and ${await toSend(page)} are now`)
    const now = await Promise.all(orders.map((o) => shipment(page, o.id)))
    await page.reload(); await settle(page, 1500)
    const kept = await Promise.all(orders.map((o) => shipment(page, o.id)))
    if (JSON.stringify(kept) !== JSON.stringify(now)) bad(`after a refresh: ${JSON.stringify(kept)}`)
    if ((await toSend(page)) !== count - 3) bad('after a refresh they are to send again')
  },
  'jobs: an order that changed since the card was made is left alone and named': async (page, bad) => {
    await drawer(page)
    const [first, second] = await waiting(page, 2)
    await ask(page, 'drawer', `Mark orders ${first.number} and ${second.number} as shipped`)
    await store(page, 'commerce', (s, id) => { s.cancelOrder(id) }, second.id)
    await press(page, 'Mark 2 as shipped')
    await settle(page, 600)
    if ((await shipment(page, first.id)).status !== 'Shipped') bad('the other one was not marked')
    if ((await shipment(page, second.id)).status === 'Shipped') bad('a cancelled order was marked as shipped')
    const card = await page.locator('.copilot-drawer .dv-job-card').last().innerText()
    if (!card.includes(`${second.number} (`)) bad(`the card does not name the one it left out: ${card.slice(-160)}`)
  },
  'jobs: “the first two” and “it” are the orders on screen': async (page, bad) => {
    await drawer(page)
    const orders = await waiting(page, 3)
    await ask(page, 'drawer', `Mark orders ${orders.map((o) => o.number).join(', ')} as shipped`)
    const two = wordsOf((await ask(page, 'drawer', 'mark the first two as shipped')).answers)
    if (!two.includes(orders[0].number) || !two.includes(orders[1].number) || two.includes(orders[2].number)) bad(`the first two: ${two.slice(0, 160)}`)
    await ask(page, 'drawer', `Where is order ${orders[2].number}?`)
    const one = wordsOf((await ask(page, 'drawer', 'ship it with FedEx')).answers)
    if (!one.includes(orders[2].number) || !one.includes('FedEx')) bad(`it: ${one.slice(0, 160)}`)
  },
  'jobs: a double press marks the orders and opens none of them': async (page, bad) => {
    await drawer(page)
    const orders = await waiting(page, 3)
    await ask(page, 'drawer', `Mark orders ${orders.map((o) => o.number).join(', ')} as shipped`)
    const at = page.url()
    const box = await page.locator('.copilot-drawer').getByRole('button', { name: 'Mark 3 as shipped' }).last().boundingBox()
    await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2, { delay: 30 })
    await settle(page, 900)
    if (page.url() !== at) bad(`it went to ${page.url()}`)
    if ((await shipment(page, orders[2].id)).status !== 'Shipped') bad('they are not marked')
    const undo = page.locator('.copilot-drawer').getByRole('button', { name: 'Undo' }).last()
    const seen = await undo.evaluate((el) => { const r = el.getBoundingClientRect(); const body = el.closest('.dv-panel__body').getBoundingClientRect(); return r.bottom <= body.bottom + 1 && r.top >= body.top })
    if (!seen) bad('Undo is out of sight after the press')
  },
  'jobs: Enter twice, or held, stays on the card with Undo at hand': async (page, bad) => {
    await drawer(page)
    const orders = await waiting(page, 3)
    await ask(page, 'drawer', `Mark orders ${orders.map((o) => o.number).join(', ')} as shipped`)
    const at = page.url()
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Mark 3 as shipped' }).last().focus()
    await page.keyboard.press('Enter')
    await settle(page, 250)
    if (!/undo/i.test(await page.evaluate(() => document.activeElement?.textContent ?? ''))) bad(`the keyboard is on ${await focused(page)}`)
    await page.keyboard.press('Enter')
    await settle(page, 600)
    if (page.url() !== at) bad(`it went to ${page.url()}`)
    if ((await shipment(page, orders[0].id)).status !== 'Shipped') bad('the second Enter took it back')
  },
  'jobs: “cancel that” drops the card, never the order, and “yes” presses nothing': async (page, bad) => {
    await visit(page, pathFor.voice())
    const [order] = await waiting(page, 1)
    const before = await shipment(page, order.id)
    await ask(page, 'voice', `Mark order ${order.number} as shipped with UPS`)
    const yes = (await ask(page, 'voice', 'yes, do it')).answers.at(-1).text
    if (!/Press Mark as shipped/.test(yes)) bad(`“yes”: ${yes}`)
    const no = (await ask(page, 'voice', 'cancel that')).answers.at(-1)
    if (!/Nothing was changed/.test(no.text) || JSON.stringify(no).includes('Review the cancellation')) bad(`“cancel that”: ${no.text}`)
    if (JSON.stringify(await shipment(page, order.id)) !== JSON.stringify(before)) bad('the order changed')
    if (await page.getByRole('button', { name: 'Mark as shipped' }).count()) bad('the dropped card can still be pressed')
  },
  'jobs: what the press did is said, in place of the line before it': async (page, bad) => {
    const said = []
    page.on('request', (r) => { if (r.url().endsWith('/api/tts')) said.push(r.postDataJSON().text) })
    page.behave({ seconds: 6 })
    await visit(page, pathFor.voice())
    await until(() => listening(page), 12_000)
    const orders = await waiting(page, 2)
    await enter(page, SURFACES.voice.box, `Mark orders ${orders.map((o) => o.number).join(' and ')} as shipped`)
    await until(() => sounding(page), 9000)
    await page.getByRole('button', { name: 'Mark 2 as shipped' }).last().click()
    await until(() => said.some((line) => /^2 orders are marked as shipped/.test(line)), 3000)
    if (!said.some((line) => /^2 orders are marked as shipped/.test(line))) bad(`said: ${said.map((line) => line.slice(0, 60)).join(' | ')}`)
    page.behave({ seconds: 0.2 })
    await settle(page, 6500)
    if (!(await listening(page))) bad('it does not listen again')
  },
  'goods: a price changes on the button, as the card says, is there after a refresh, and Undo takes it back': async (page, bad) => {
    const glide = () => store(page, 'commerce', (s) => { const p = s.products.find((p) => p.id === 1003); return { price: p.price, was: p.compareAtPrice, hidden: !!p.hiddenFromStorefront } })
    const chat = page.locator('.davinci-copilot')
    await visit(page, pathFor.full())
    const before = await glide()
    await ask(page, 'full', 'Put the Glide 350 at $429')
    if (JSON.stringify(await glide()) !== JSON.stringify(before)) bad('it changed before anyone pressed the button')
    const card = await chat.locator('.dv-job-card').last().innerText()
    for (const word of ['$429', '$449', 'Glide 350', 'Amazon']) if (!card.includes(word)) bad(`the card does not show ${word}`)
    await chat.getByRole('button', { name: 'Change price' }).last().dblclick()
    await settle(page)
    if ((await glide()).price !== '429.00') bad(`the price is ${(await glide()).price}`)
    await page.reload()
    await page.waitForSelector('.davinci-copilot .dv-job-card')
    if ((await glide()).price !== '429.00') bad('a refresh takes the new price away')
    await chat.getByRole('button', { name: 'Undo' }).last().click({ timeout: 8000 })
    await settle(page)
    if (JSON.stringify(await glide()) !== JSON.stringify(before)) bad('Undo does not bring the price back')
  },
  'goods: hidden, moved and taken off: “it” is the product on the card': async (page, bad) => {
    const look = () => store(page, 'commerce', (s) => { const p = s.products.find((p) => p.id === 1003); return { hidden: !!p.hiddenFromStorefront, stock: s.productStock(p), last: s.stockHistory[0]?.actor } })
    await drawer(page)
    const before = await look()
    await ask(page, 'drawer', 'How many Glide 350 do we have in stock?')
    await ask(page, 'drawer', 'move 10 to Texas')
    if (JSON.stringify((await look()).stock) !== JSON.stringify(before.stock)) bad('stock moved before anyone pressed the button')
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Move 10 units' }).last().click()
    await settle(page, 900)
    const moved = await look()
    if (moved.stock['Retail Hub - TX'] !== 10 || moved.stock['Main Warehouse - FL'] !== before.stock['Main Warehouse - FL'] - 10) bad(`stock is ${JSON.stringify(moved.stock)}`)
    if (!/^Da Vinci for /.test(moved.last ?? '')) bad(`the movement is by “${moved.last}”`)
    await ask(page, 'drawer', 'hide it')
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Hide product' }).last().click()
    await settle(page, 900)
    if (!(await look()).hidden) bad('it is not hidden')
    await press(page, 'Undo')
    await settle(page)
    if ((await look()).hidden) bad('Undo leaves it hidden')
  },
  'goods: taking stock off is a request for a person who may only count': async (page, bad) => {
    await drawer(page)
    await store(page, 'rbac', (s) => { s.users.push({ ...s.users[1], id: 'counter', name: 'Cara Counter', roleIds: ['role-mcc-stock-counter'], status: 'active' }); s.currentUserId = 'counter' })
    const bondi = () => store(page, 'commerce', (s) => ({ there: s.productStock(s.products.find((p) => p.id === 1003))['Bondi Junction'], asked: s.stocktakes.filter((t) => t.status === 'Awaiting approval').length }))
    const before = await bondi()
    await ask(page, 'drawer', 'Take 3 Glide 350 off in Bondi, they are damaged')
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Send for approval' }).last().click()
    await settle(page, 900)
    const after = await bondi()
    if (after.there !== before.there) bad('stock changed without approval')
    if (after.asked !== before.asked + 1) bad('nobody was asked')
    for (const said of ['Put the Glide 350 at $429', 'Move 3 Glide 350 to Texas']) {
      const { answers } = await ask(page, 'drawer', said)
      if (!/your role can’t/i.test(answers.map((m) => m.text).join(' '))) bad(`“${said}”: ${answers.at(-1).text.slice(0, 90)}`)
    }
  },
  'goods: a draft order is saved as the card says, opens on its page, and is there after a refresh': async (page, bad) => {
    const drafts = () => store(page, 'commerce', (s) => s.draftOrders.map((d) => ({ id: d.id, number: d.draftNumber, customer: d.customer, total: d.total, status: d.status })))
    await drawer(page)
    const before = await drafts()
    await ask(page, 'drawer', 'Make a draft order for Northside Tire with 4 cabin air filters')
    if ((await drafts()).length !== before.length) bad('it was saved before anyone pressed the button')
    const total = await page.locator('.copilot-drawer .dv-job-card__total').last().innerText()
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Save as draft' }).last().dblclick()
    await settle(page)
    const made = (await drafts()).filter((d) => !before.some((b) => b.id === d.id))
    if (made.length !== 1) return bad(`${made.length} drafts were made`)
    await settle(page, 500)
    if (made[0].customer !== 'Nina Kowalski' || made[0].status !== 'Open' || !total.includes(made[0].total)) bad(`the card says ${total} and the draft ${JSON.stringify(made[0])}`)
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Open draft' }).last().click()
    await page.waitForURL(/orders\/drafts\/\d+/)
    await settle(page, 1200)
    if (!(await page.locator('main').innerText()).includes('Cabin Air Filter')) bad('the draft’s page does not show what is in it')
    await drawer(page)
    if ((await drafts()).length !== before.length + 1) bad('a refresh takes the draft away')
  },
  'goods: “yes” presses nothing, and what the press did is said aloud': async (page, bad) => {
    const said = []
    const price = () => store(page, 'commerce', (s) => s.products.find((p) => p.id === 1003).price)
    page.on('request', (r) => { if (r.url().endsWith('/api/tts')) said.push(r.postDataJSON().text) })
    await visit(page, pathFor.voice())
    await until(() => listening(page), 12_000)
    await ask(page, 'voice', 'Put the Glide 350 at $429')
    const { answers } = await ask(page, 'voice', 'yes, do it')
    if (!/Press Change price/.test(answers.map((m) => m.text).join(' '))) bad(`“yes” was answered with ${answers.at(-1)?.text.slice(0, 80)}`)
    if ((await price()) !== '449.00') bad('“yes” changed the price')
    await page.getByRole('button', { name: 'Change price' }).last().click()
    if (!(await until(() => said.some((line) => /now costs \$429/.test(line)), 6000))) bad(`said: ${said.map((line) => line.slice(0, 60)).join(' | ')}`)
    if ((await price()) !== '429.00') bad('the button did not change it')
  },
  'goods: the open product page takes over what Da Vinci changed, and its Save keeps it': async (page, bad) => {
    const kept = (id) => store(page, 'commerce', (s, id) => { const p = s.products.find((p) => p.id === id); return { price: p.price, hidden: !!p.hiddenFromStorefront, versions: (p.detail?.variantsList ?? []).map((v) => v.price) } }, id)
    const chat = page.locator('.copilot-drawer')
    await drawer(page, '/commerce/2000290/products/3014/edit')
    await ask(page, 'drawer', 'put it at $39')
    await chat.getByRole('button', { name: 'Change price' }).last().click()
    await settle(page, 900)
    if (!/39\.00/.test(await page.locator('main').innerText())) bad('the page still shows the old price')
    if (await chat.getByRole('button', { name: 'Open product' }).count()) bad('“Open product” is offered on that product’s own page')
    await ask(page, 'drawer', 'hide it')
    await chat.getByRole('button', { name: 'Hide product' }).last().click()
    await settle(page, 900)
    await store(page, 'copilot', (s) => s.close?.())
    await page.getByLabel('Subtitle').first().fill('For the market')
    await page.locator('main').getByRole('button', { name: /^Save/ }).first().click()
    await settle(page, 1500)
    const now = await kept(3014)
    if (now.price !== '39.00' || !now.hidden || now.versions.some((price) => price !== '39.00')) bad(`after Save it is ${JSON.stringify(now)}`)
    await drawer(page, '/commerce/2000290/products/3001/edit/wizard')
    await ask(page, 'drawer', 'Put the Organic Cotton Tee at $45')
    await chat.getByRole('button', { name: 'Change price' }).last().click()
    await settle(page, 900)
    const fields = await page.evaluate(() => [...document.querySelectorAll('.pw-part--price input')].map((el) => el.value))
    if (!/45\.00/.test(await page.locator('main').innerText()) && !fields.some((value) => value === '45.00')) bad('the wizard still has the old price')
  },
  'goods: a row under “Which one is it?” is the answer, and the bubble says what was pressed': async (page, bad) => {
    for (const [surface, at] of [['drawer', pathFor.page()], ['full', pathFor.full()], ['voice', pathFor.voice()]]) {
      if (surface === 'drawer') await drawer(page, at)
      else { await visit(page, at); await settle(page, 900) }
      const before = page.url()
      await ask(page, surface, 'Put the urban helmet at $59')
      await page.locator('.dv-job-card__item').filter({ visible: true }).nth(1).click()
      if (!(await until(() => page.getByRole('button', { name: 'Change price' }).filter({ visible: true }).count(), 6000))) { bad(`${surface}: the row did not answer`); continue }
      if (!page.url().startsWith(before)) bad(`${surface}: it left for ${page.url()}`)
      const card = await page.locator('.dv-job-card').filter({ visible: true }).last().innerText()
      if (!/Sand/.test(card) || !/\$59/.test(card)) bad(`${surface}: the card is ${card.slice(0, 80)}`)
      const bubbles = await page.evaluate(() => [...document.querySelectorAll('.dv-msg-user__bubble, .dvx__turn--user .dvx__msg')].filter((el) => el.offsetParent).map((el) => el.innerText))
      if (bubbles.at(-1) !== 'Halocap Urban Helmet - Sand') bad(`${surface}: the bubble says “${bubbles.at(-1)}”`)
    }
  },
  'goods: taken back, the card crosses out what does not count any more': async (page, bad) => {
    await drawer(page)
    await ask(page, 'drawer', 'Put the Glide 350 at $429')
    const card = page.locator('.copilot-drawer .dv-job-card').last()
    await card.getByRole('button', { name: 'Change price' }).click()
    await settle(page, 900)
    await card.getByRole('button', { name: 'Undo' }).click()
    await settle(page)
    const now = await card.evaluate((el) => ({ big: el.querySelector('.dv-job-card__big').innerText, line: getComputedStyle(el.querySelector('.dv-job-card__big')).textDecorationLine, was: el.querySelector('.dv-job-card__was').innerText }))
    if (now.big !== '$449' || now.was !== '$429' || now.line !== 'none') bad(`it shows ${JSON.stringify(now)}`)
  },
  'goods: a draft for a business is found by the business': async (page, bad) => {
    await drawer(page)
    await ask(page, 'drawer', 'Make a draft order for Northside Tire with 4 cabin air filters')
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Save as draft' }).last().click()
    await settle(page)
    await visit(page, '/commerce/2000290/orders/drafts')
    await page.locator('main').getByPlaceholder(/search/i).first().fill('Northside')
    await settle(page, 900)
    if (!(await page.locator('main tbody').innerText()).includes('Northside Tire & Brake')) bad('no draft of that business is found')
  },
  'service: a reply goes into the box of the ticket that is open, above the sign-off, and is not sent': async (page, bad) => {
    await visit(page, '/service/2000290/tickets/1523')
    await SURFACES.drawer.open(page)
    const thread = () => store(page, 'tickets', (s) => s.find(1523).thread.length)
    const before = await thread()
    await ask(page, 'drawer', 'Draft a reply to this ticket')
    const card = await page.locator('.copilot-drawer .dv-job-card').last().innerText()
    if (!/Hi Rohan,/.test(card) || !/refunded in full/.test(card)) bad(`the card says ${card.slice(0, 120)}`)
    if (/Finance|5–7/.test(card)) bad('the internal note is in the reply')
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Put in reply box' }).last().dblclick()
    await settle(page, 900)
    const box = await store(page, 'tickets', (s) => s.drafts[1523]?.body ?? '')
    if (box.split('refunded in full').length !== 2) bad(`the box holds ${JSON.stringify(box.slice(0, 160))}`)
    if (await page.locator('.tw-composer-body textarea').count() !== 1) bad('the reply box is not open on the page')
    else if ((await page.locator('.tw-composer-body textarea').inputValue()) !== box) bad('the page shows other words than the box holds')
    if ((await thread()) !== before) bad('something was sent')
    await press(page, 'Undo')
    await settle(page, 900)
    if (await store(page, 'tickets', (s) => !!s.drafts[1523]?.body.includes('refunded'))) bad('Undo leaves it in the box')
  },
  'service: “this ticket” is the one beside the list, and a change shows on the page at once': async (page, bad) => {
    await visit(page, '/service/2000290/tickets?selected=1519')
    await SURFACES.drawer.open(page)
    await ask(page, 'drawer', 'assign this ticket to Priya')
    await press(page, 'Assign ticket')
    await settle(page, 900)
    if ((await store(page, 'tickets', (s) => s.find(1519).assignee)) !== 'Priya Shah') bad('it is not with Priya')
    if (page.viewportSize().width > 1000 && !/Priya Shah/.test(await page.locator('main').innerText())) bad('the page does not show who has it now')
    await page.reload()
    await page.waitForTimeout(1500)
    if ((await store(page, 'tickets', (s) => s.find(1519).assignee)) !== 'Priya Shah') bad('a refresh takes it back')
  },
  'service: a row of a list opens its ticket, and a row under a question answers it': async (page, bad) => {
    await drawer(page)
    await ask(page, 'drawer', 'Summarize Rohan’s ticket')
    await page.locator('.copilot-drawer .dv-job-card__item').filter({ hasText: 'Where is my refund?' }).last().click()
    await settle(page, 2500)
    if (!/Rohan Bhatia is open/.test(await page.locator('.copilot-drawer').innerText())) bad('the row does not answer')
    await ask(page, 'drawer', 'Which tickets does Chris have?')
    await page.locator('.copilot-drawer .dv-job-card__item').filter({ hasText: 'Exchange for a different size' }).last().click()
    await page.waitForURL(/tickets\/1512/, { timeout: 8000 })
  },
  'accounts: a delivery is skipped on the button, its page says so, a refresh keeps it, and Undo puts it back': async (page, bad) => {
    const look = () => store(page, 'subscriptions', (s) => { const c = s.contracts.find((x) => x.number === 'S-1001'); return { next: c.nextChargeOn, history: c.history.length } })
    const chat = page.locator('.davinci-copilot')
    await visit(page, pathFor.full())
    const before = await look()
    await ask(page, 'full', "Skip Emma's next delivery")
    if ((await look()).next !== before.next) bad('it was skipped before anyone pressed the button')
    await chat.getByRole('button', { name: 'Skip delivery' }).last().dblclick()
    await settle(page, 900)
    const after = await look()
    if (after.history !== before.history + 1 || after.next <= before.next) bad(`a double-click leaves ${JSON.stringify(after)}`)
    await chat.getByRole('button', { name: 'Open subscription' }).last().click()
    await page.waitForURL(/subscribers\//)
    await settle(page, 900)
    if (!/Skipped the delivery/.test(await page.locator('main').innerText())) bad('its page does not say so')
    await go(page, pathFor.full())
    await page.reload()
    await page.waitForSelector('.davinci-copilot .dv-job-card')
    if ((await look()).next !== after.next) bad('a refresh takes it back')
    await chat.getByRole('button', { name: 'Undo' }).last().click({ timeout: 8000 })
    await settle(page)
    if (JSON.stringify(await look()) !== JSON.stringify(before)) bad('Undo does not put it back')
  },
  'accounts: a cancellation, a payment and an invoice open at their form, and nothing is done': async (page, bad) => {
    const look = () => store(page, 'subscriptions', (s, _m, stores) => JSON.stringify([s.contracts, stores.get('tradeAccounts')?.invoices]))
    await drawer(page)
    const before = await look()
    for (const [said, button, words] of [["Cancel Emma's subscription", 'Review the cancellation', /Cancel this subscription\?/], ["Retry Noah's payment", 'Review the retry', /Retry/], ["Change Olivia Bennett's plan", 'Choose a plan', /plan/i], ['Mark INV-1002 as paid', 'Record the payment', /INV-1002/]]) {
      // On a phone the drawer makes way for the page.
      if (!(await page.locator('.copilot-drawer textarea').first().isVisible().catch(() => false))) await SURFACES.drawer.open(page)
      await ask(page, 'drawer', said)
      await page.locator('.copilot-drawer').getByRole('button', { name: button }).last().click()
      await settle(page, 1400)
      const open = page.getByRole('dialog').filter({ hasText: words })
      if (!(await open.count())) bad(`“${said}”: ${button} opens no form`)
      if (/[?&](?:start|invoice)=/.test(page.url())) bad(`${page.url()} would open it again after a refresh`)
      await page.keyboard.press('Escape')
      await settle(page)
    }
    if ((await look()) !== before) bad('something was done')
  },
  'accounts: the page shows what was just said, also when it is open on something else': async (page, bad) => {
    await drawer(page)
    const active = () => page.locator('main [role=tab][aria-selected=true], main [aria-pressed=true]').first().innerText().then((t) => t.replace(/\s+/g, ' '))
    for (const [said, button, tab] of [
      ['Any overdue invoices?', 'Open invoices', /^Overdue 1/], ['Who owes us money?', 'Open invoices', /^All/], ['Any overdue invoices?', 'Open invoices', /^Overdue 1/],
      ['Show rejected applications', 'Open applications', /^Rejected/], ['Any applications waiting?', 'Open applications', /^Pending/],
      ['Which renewals failed?', 'Open Subscribers', /^Failed renewals/], ['How many subscriptions do we have?', 'Open Subscribers', /^All/], ['Which subscriptions are paused?', 'Open Subscribers', /^Paused/],
    ]) {
      if (!(await page.locator('.copilot-drawer textarea').first().isVisible().catch(() => false))) await SURFACES.drawer.open(page)
      await ask(page, 'drawer', said)
      await page.locator('.copilot-drawer').getByRole('button', { name: button }).last().click()
      await settle(page, 1300)
      if (!tab.test(await active())) bad(`“${said}”: the page is on ${await active()}`)
    }
    // The tab changed by hand, and the same asked again.
    await page.locator('main').getByRole('tab', { name: /^All/ }).first().click()
    if (!(await page.locator('.copilot-drawer textarea').first().isVisible().catch(() => false))) await SURFACES.drawer.open(page)
    await ask(page, 'drawer', 'Which subscriptions are paused?')
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Open Subscribers' }).last().click()
    await settle(page, 1300)
    if (!/^Paused/.test(await active())) bad(`asked again after the tab was changed: the page is on ${await active()}`)
  },
  'accounts: an invitation opens filled in, once, and its address is not in the page’s': async (page, bad) => {
    const users = () => store(page, 'rbac', (s) => s.users.length)
    await drawer(page)
    const before = await users()
    await ask(page, 'drawer', 'Invite tom@example.com as a stock counter')
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Open the invitation' }).last().click()
    await page.waitForURL(/users-permissions/)
    await settle(page, 1200)
    const form = page.getByRole('dialog').filter({ hasText: 'Invite users' })
    if (!(await form.count())) return bad('the invitation is not open')
    if (!/tom@example\.com/.test(await form.last().innerText())) bad('it has no address in it')
    if (!(await form.last().getByRole('checkbox', { name: /Stock Counter/ }).isChecked().catch(() => false))) bad('the role is not chosen')
    if (/tom/i.test(page.url())) bad(`the address is in ${page.url()}`)
    if ((await users()) !== before) bad('somebody was invited')
    await page.reload()
    await settle(page, 1500)
    // A closed drawer stays on the page, off its right edge.
    if (((await page.getByRole('dialog').filter({ hasText: 'Invite users' }).last().boundingBox())?.x ?? 1e4) < page.viewportSize().width) bad('a refresh opens it again')
  },
  'marketing: a journey is paused on the button, its page says so, a refresh keeps it, and Undo starts it again': async (page, bad) => {
    const status = () => store(page, 'campaigns', (s) => s.journeys.find((j) => j.id === 1).status)
    const chat = page.locator('.davinci-copilot')
    await visit(page, pathFor.full())
    await ask(page, 'full', 'Pause the welcome journey')
    if ((await status()) !== 'Active') bad('it was paused before anyone pressed the button')
    const card = await chat.locator('.dv-job-card').last().innerText()
    for (const word of ['Welcome Series', '18,432', '4,201', 'Active']) if (!card.includes(word)) bad(`the card does not show ${word}`)
    await chat.getByRole('button', { name: 'Pause journey' }).last().dblclick()
    await settle(page)
    if ((await status()) !== 'Paused') bad(`it is ${await status()}`)
    await go(page, '/accounts/2000290/journeys')
    if (!/Paused/.test(await page.locator('main tbody tr', { hasText: 'Welcome Series' }).first().innerText())) bad('its page does not say that it is paused')
    await go(page, pathFor.full())
    await page.reload()
    await page.waitForSelector('.davinci-copilot .dv-job-card')
    if ((await status()) !== 'Paused') bad('a refresh starts it again')
    await chat.getByRole('button', { name: 'Undo' }).last().click({ timeout: 8000 })
    await settle(page)
    if ((await status()) !== 'Active') bad('Undo does not start it again')
  },
  'marketing: a paused campaign is a draft on its page, and Undo gives it its day back': async (page, bad) => {
    const look = () => store(page, 'campaigns', (s) => { const c = s.campaigns.find((c) => /^Spring Collection/.test(c.name)); return `${c.status} ${c.sentDate}` })
    await drawer(page)
    const before = await look()
    await ask(page, 'drawer', 'How is the spring collection campaign doing?')
    await ask(page, 'drawer', 'pause it')
    if ((await look()) !== before) bad('it changed before anyone pressed the button')
    await press(page, 'Pause campaign')
    await settle(page, 900)
    if (!/^Draft/.test(await look())) bad(`it is ${await look()}`)
    await press(page, 'Undo')
    await settle(page)
    if ((await look()) !== before) bad(`after Undo it is ${await look()}, and was ${before}`)
  },
  'marketing: side by side, each name opens its own report, with the same figures': async (page, bad) => {
    for (const nth of [0, 1]) {
      await drawer(page)
      await ask(page, 'drawer', 'Compare my last two campaigns')
      const table = page.locator('.copilot-drawer .dv-job-card__compare').last()
      const name = (await table.getByRole('button').nth(nth).innerText()).replace(/^Open\s+/, '') // "Open" is for a screen reader
      const told = await table.evaluate((el, n) => Object.fromEntries([...el.querySelectorAll('tbody tr')].map((row) => [row.querySelector('th').innerText, row.querySelectorAll('td')[n].childNodes[0].textContent])), nth)
      await table.getByRole('button').nth(nth).click()
      await page.waitForURL(/campaigns\/\d+\/report/, { timeout: 8000 })
      await settle(page, 1500)
      const report = await page.locator('main').innerText()
      if (!report.includes(name)) bad(`${name} opens another report`)
      for (const what of ['Sent', 'Opened', 'Clicked', 'Revenue']) if (!report.includes(told[what])) bad(`${name}: ${what} is ${told[what]} on the card, and not on its report`)
    }
  },
  'marketing: the comparison fits the narrowest phone, and words stay whole': async (page, bad) => {
    for (const width of [390, 360, 320]) {
      await page.setViewportSize({ width, height: 844 })
      await drawer(page)
      await ask(page, 'drawer', 'compare the welcome and win-back journeys')
      const wide = await page.locator('.copilot-drawer .dv-job-card').last().evaluate((el) => { const table = el.querySelector('table'); return { card: el.scrollWidth - el.clientWidth, table: Math.round(table.getBoundingClientRect().right - el.getBoundingClientRect().right) } })
      if (wide.card > 0 || wide.table > 0) bad(`at ${width} the table is ${JSON.stringify(wide)} too wide`)
    }
  },
  'marketing: a text is saved as a draft once, opens on its page as the card said, and is never sent': async (page, bad) => {
    const texts = () => store(page, 'sms', (s) => s.smsCampaigns.map(({ id, status, audience, message, sent }) => ({ id, status, audience, message, sent })))
    await drawer(page)
    const before = await texts()
    await ask(page, 'drawer', 'Draft a text message for my VIPs saying “We open at 9 on Saturday”')
    if ((await texts()).length !== before.length) bad('it was saved before anyone pressed the button')
    const to = (await page.locator('.copilot-drawer .dv-job-card').last().innerText()).match(/To\s+(.+?), ([\d,]+) contacts/)
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Save as draft' }).last().dblclick()
    await settle(page)
    const made = (await texts()).filter(({ id }) => !before.some((b) => b.id === id))
    if (made.length !== 1) return bad(`${made.length} drafts were made`)
    if (made[0].status !== 'Draft' || made[0].sent || made[0].audience !== to?.[1]) bad(`the card says ${to?.[0]} and the draft ${JSON.stringify(made[0])}`)
    const { answers } = await ask(page, 'drawer', 'send it')
    if (!/don’t send messages myself/.test(answers.map((m) => m.text).join(' '))) bad(`“send it”: ${answers.at(-1)?.text.slice(0, 90)}`)
    if ((await texts()).find(({ id }) => id === made[0].id).status !== 'Draft') bad('it was sent')
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Open draft' }).last().click()
    await page.waitForURL(/sms_campaigns\/new\?.*id=\d+/)
    await settle(page, 1200)
    if (!/We open at 9 on Saturday/.test(await page.evaluate(() => `${document.querySelector('main').innerText} ${[...document.querySelectorAll('main textarea, main input')].map((el) => el.value).join(' ')}`))) bad('its page does not have the words')
  },
  'marketing: a tag is on the contacts and in the list of tags, stays after a refresh, and Undo takes it off': async (page, bad) => {
    const look = () => store(page, 'contacts', (s, _more, stores) => ({ on: s.contacts.filter((c) => c.tags.includes('Holiday 2026')).length, listed: stores.get('cdpEntities')?.tags.find((t) => t.name === 'Holiday 2026')?.count ?? null }))
    const chat = page.locator('.davinci-copilot')
    await visit(page, pathFor.full())
    await ask(page, 'full', 'Tag my VIPs as Holiday 2026')
    if ((await look()).on) bad('it was put on before anyone pressed the button')
    const size = Number((await chat.locator('.dv-job-card').last().innerText()).match(/Contacts\s+([\d,]+)/)[1].replace(/,/g, ''))
    await chat.getByRole('button', { name: `Tag ${size} contacts` }).last().dblclick()
    await settle(page, 900) // the card takes no other press for 0.7 seconds
    if ((await look()).on !== size) bad(`${(await look()).on} contacts have it, not ${size}`)
    await chat.getByRole('button', { name: 'See them' }).last().click()
    await page.waitForURL(/contacts\?tag=/)
    await settle(page, 900)
    if (!new RegExp(`\\b${size}\\b`).test(await page.locator('main').innerText())) bad(`“See them” does not list ${size}`) // a phone leaves the Tags column out
    await go(page, '/accounts/2000290/tags')
    await page.locator('main').getByPlaceholder(/search/i).first().fill('Holiday 2026')
    await settle(page, 900)
    if (!new RegExp(`Holiday 2026[^]*\\b${size}\\b`).test(await page.locator('main tbody').innerText())) bad('the Tags page does not count it')
    await go(page, pathFor.full())
    await page.reload()
    await page.waitForSelector('.davinci-copilot .dv-job-card')
    if ((await look()).on !== size) bad('a refresh takes it off')
    await chat.getByRole('button', { name: 'Undo' }).last().click({ timeout: 8000 })
    await settle(page)
    const after = await look()
    if (after.on || after.listed !== null) bad(`after Undo: ${JSON.stringify(after)}`)
  },
  'marketing: the file holds the contacts the card counted, and the page exports the same columns': async (page, bad) => {
    await drawer(page)
    await ask(page, 'drawer', 'Export my lapsed buyers')
    const size = Number((await page.locator('.copilot-drawer .dv-job-card__big').last().innerText()).replace(/,/g, ''))
    const [file] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.locator('.copilot-drawer').getByRole('button', { name: 'Download file' }).last().dblclick()])
    const { readFile } = await import('node:fs/promises')
    const lines = (await readFile(await file.path(), 'utf8')).split('\n')
    if (lines.length - 1 !== size) bad(`${lines.length - 1} contacts are in the file, not ${size}`)
    if (!/^First Name|Email/.test(lines[0])) bad(`it starts with ${lines[0].slice(0, 80)}`)
    const said = await page.locator('.copilot-drawer .dv-job-card').last().innerText()
    if (!said.includes(`Downloaded: ${size.toLocaleString('en-US')} contacts`)) bad('the card does not say what was downloaded')
  },
  'marketing: “yes” presses nothing, and what the press did is said aloud': async (page, bad) => {
    const said = []
    const status = () => store(page, 'campaigns', (s) => s.journeys.find((j) => j.id === 1).status)
    page.on('request', (r) => { if (r.url().endsWith('/api/tts')) said.push(r.postDataJSON().text) })
    await visit(page, pathFor.voice())
    await until(() => listening(page), 12_000)
    await ask(page, 'voice', 'Pause the welcome journey')
    if (!said.some((line) => /4,201 people/.test(line))) bad(`who is in it is not said: ${said.at(-1)?.slice(0, 90)}`)
    const { answers } = await ask(page, 'voice', 'yes, do it')
    if (!/Press Pause journey/.test(answers.map((m) => m.text).join(' '))) bad(`“yes” was answered with ${answers.at(-1)?.text.slice(0, 80)}`)
    if ((await status()) !== 'Active') bad('“yes” paused it')
    await page.getByRole('button', { name: 'Pause journey' }).last().click()
    if (!(await until(() => said.some((line) => /journey is paused/.test(line)), 6000))) bad(`said: ${said.map((line) => line.slice(0, 60)).join(' | ')}`)
    if ((await status()) !== 'Paused') bad('the button did not pause it')
  },
  'marketing: a role that may not is told so, and gets no card': async (page, bad) => {
    await drawer(page)
    await store(page, 'rbac', (s) => { s.users.push({ ...s.users[1], id: 'counter', name: 'Cara Counter', roleIds: ['role-mcc-stock-counter'], status: 'active' }); s.currentUserId = 'counter' })
    for (const said of ['Pause the welcome journey', 'Compare my last two campaigns', 'Draft a text message for my VIPs', 'Tag my VIPs as Gold', 'Export my lapsed buyers']) {
      const { answers } = await ask(page, 'drawer', said)
      if (!/your role can’t/i.test(answers.map((m) => m.text).join(' ')) || answers.some((m) => m.componentData?.some((c) => c.props.cards?.some((card) => card.type === 'job')))) bad(`“${said}”: ${answers.at(-1).text.slice(0, 90)}`)
    }
  },
  'today: where nothing can be counted, nothing is called clear': async (page, bad) => {
    await drawer(page, pathFor.page('2000292'))
    const { answers } = await ask(page, 'drawer', 'What needs my attention today?')
    const text = answers.map((m) => m.text).join(' ')
    if (/everything is|all clear|up to date/i.test(text) || !/none for you to see in this account/.test(text)) bad(`it says “${text.slice(0, 120)}”`)
  },
  'advisor: a role that cannot see orders gets no figures of them': async (page, bad) => {
    let told = ''
    page.on('request', (r) => { if (r.url().endsWith('/api/gemini')) told = r.postDataJSON().context })
    await drawer(page)
    await ask(page, 'drawer', 'How many journeys are running?')
    if (!/awaiting fulfilment/.test(told) || !/Support tickets: \d+/.test(told)) bad('the owner’s figures are missing')
    await store(page, 'rbac', (s) => { s.currentUserId = s.users.find((u) => !s.effectivePermissions(u.id).has('commerce.orders.view')).id })
    await ask(page, 'drawer', 'How many customers do I have?')
    if (/awaiting fulfilment/.test(told) || !/cannot open orders/.test(told)) bad('the advisor is told how many orders wait')
  },
  // ── A product draft ──
  'product: a second draft starts clean': async (page, bad) => {
    await drawer(page, `/commerce/${2000290}/products`)
    await enter(page, SURFACES.drawer.box, 'Add a men’s trail running shoe with sizes, by Northlane, $129')
    await page.locator('.copilot-drawer').getByRole('button', { name: /Apply/ }).last().click({ timeout: 9000 })
    await page.waitForURL(/product/)
    await settle(page, 900)
    await SURFACES.drawer.open(page) // on a phone it stepped aside for the form
    await enter(page, SURFACES.drawer.box, 'Create a ceramic mug called Aurora Mug')
    await until(() => page.evaluate(() => /Aurora Mug/.test([...document.querySelectorAll('.copilot-drawer .dv-msg-bot')].at(-1)?.innerText ?? '')), 6000)
    await page.locator('.copilot-drawer').getByRole('button', { name: /Apply/ }).last().click()
    await settle(page, 900)
    const values = () => page.evaluate(() => [...document.querySelectorAll('main input, main textarea')].map((el) => el.value).filter(Boolean).concat([...document.querySelectorAll('main .v-chip, main .v-select__selection-text, main .v-combobox__selection')].map((el) => el.innerText.trim())))
    await store(page, 'copilot', (s) => s.close())
    await settle(page)
    const details = await values()
    if (!details.some((v) => v === 'Aurora Mug')) bad(`the title is not the mug’s: ${details.slice(0, 4).join(' | ')}`)
    if (details.some((v) => /Northlane/.test(v))) bad('the shoe’s brand is left')
    await page.locator('main').getByRole('button', { name: /Variants/ }).first().click()
    await settle(page, 700)
    const variants = await values()
    if (variants.some((v) => /^129/.test(v))) bad('the shoe’s price is left')
    if (variants.includes('13')) bad('the shoe’s sizes are left')
  },
  'product: a question while drafting is answered': async (page, bad) => {
    await drawer(page, `/commerce/${2000290}/products`)
    await enter(page, SURFACES.drawer.box, 'Create a commuter helmet called Halo Lite, $79')
    await until(() => page.evaluate(() => /Halo Lite/.test([...document.querySelectorAll('.copilot-drawer .dv-msg-bot')].at(-1)?.innerText ?? '')), 6000)
    const { answers } = await ask(page, 'drawer', 'Take me to orders')
    if (/draft for Halo/i.test(answers.map((m) => m.text).join(' '))) bad('it answers with another product draft')
  },

  // ── Found by reading the fixes ──
  'ways: another account opens from the full page': async (page, bad) => {
    await visit(page, pathFor.full())
    await ask(page, 'full', "How's revenue this week?")
    await page.locator('.user-pill').click()
    await page.locator('.um-account-trigger').click()
    const other = page.locator('.um-item[aria-pressed="false"]').first()
    const id = /\b(\d{7})\b/.exec(await other.innerText())?.[1]
    await other.click()
    if (!(await until(() => page.url().includes(`/accounts/${id}/`)))) return bad(`it stays on ${page.url()}`)
    await settle(page, 600)
    if (!page.url().includes(`/accounts/${id}/`)) bad('it goes back to the first account')
    if (await page.getByText('no longer available').count()) bad('it looks for the other account’s conversation')
    if ((await thread(page)).length) bad('the first account’s conversation is on screen')
  },
  'ways: on a phone, a draft opens from a page Da Vinci led to': async (page, bad) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await drawer(page)
    await ask(page, 'drawer', 'Take me to orders')
    await page.locator('.copilot-drawer .dv-msg-bot').last().getByRole('button', { name: /Open|Go/ }).first().click()
    await until(() => page.url().includes('/orders'))
    await settle(page)
    await SURFACES.drawer.open(page)
    await ask(page, 'drawer', 'Draft a flash sale campaign for my VIP customers')
    await press(page, 'Continue with a draft')
    await press(page, 'Review editable draft')
    if (!(await until(() => page.evaluate(() => [...document.querySelectorAll('main input')].some((el) => /Flash Sale/.test(el.value)))))) bad(`the draft is not open: ${page.url()}`)
  },
  'voice: guided setup, a message sent while the question is asked': async (page, bad) => {
    page.behave({ seconds: 3 })
    await visit(page, `${pathFor.voice()}?onboarding=setup`)
    await page.getByRole('button', { name: /Start with voice/i }).click()
    if (!(await until(async () => (await thread(page)).length === 2 && (await sounding(page)) > 0, 12_000))) return bad('the first question is not asked')
    await watchOverlap(page)
    await enter(page, SURFACES.voice.box, "How's revenue this week?")
    await settle(page, 5000)
    if ((await overlap(page)) > 2) bad('the microphone is open while Da Vinci speaks')
    if ((await thread(page)).filter((m) => m.role === 'user').length !== 1) bad('something was posted that nobody said')
  },
  'thread: a second question is answered in its own chat': async (page, bad) => {
    page.behave({ wait: 1500 })
    await visit(page, pathFor.voice())
    await enter(page, SURFACES.voice.box, 'How many journeys are running?')
    await settle(page, 300)
    await page.getByRole('button', { name: 'New chat' }).first().click()
    await enter(page, SURFACES.voice.box, "How's revenue this week?")
    await until(async () => (await thread(page)).length >= 2)
    await settle(page, 2500)
    const kept = await store(page, 'copilot', (s) => JSON.stringify([...Array(localStorage.length)].map((_, i) => localStorage.getItem(localStorage.key(i))).filter((v) => /journeys are running/.test(v ?? ''))))
    if (/offline/i.test(kept)) bad('the first question is answered with “offline”')
    if ((await thread(page)).some((m) => /journeys are running/.test(m.text))) bad('the first question is in the new chat')
  },
  'jobs: what a coupon cannot do is said': async (page, bad) => {
    await drawer(page)
    const text = wordsOf((await ask(page, 'drawer', 'Create a coupon for VIP customers, $10 off orders over $50, until Sunday')).answers)
    if (!/\$10 off/.test(text)) bad('the discount is not $10')
    if (!/orders over \$50/.test(text) || !/VIP customers/.test(text)) bad(`the conditions are dropped without a word: ${text.slice(0, 160)}`)
  },
  // ── Found by people on the live site ──
  'landing: the round arrow sends the question': async (page, bad) => {
    await visit(page, `/accounts/${2000290}/da-vinci`)
    await page.fill('textarea[aria-label="Ask Da Vinci"]', 'Take me to orders')
    const box = await page.getByRole('button', { name: 'Ask', exact: true }).boundingBox()
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    if (!(await until(async () => (await thread(page)).length >= 2))) return bad('nothing was sent')
    await settle(page, 400)
    if (size === 'desktop' && !(await page.evaluate(() => document.activeElement?.matches('.dv-composer__input')))) bad('the next question cannot be typed at once')
  },
  'voice: Interrupt pressed twice goes on listening': async (page, bad) => {
    page.behave({ seconds: 6 })
    await visit(page, pathFor.voice())
    await until(() => listening(page), 12_000)
    await page.evaluate(() => window.__voice.say("How's revenue this week?"))
    await until(async () => (await page.getAttribute('.dvx', 'data-orb-state')) === 'speaking')
    const at = await page.locator('.dvx__centermic').first().boundingBox()
    for (let i = 0; i < 2; i++) { await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2); await settle(page, 130) }
    await settle(page, 900)
    if ((await page.getAttribute('.dvx', 'data-live')) !== 'true' || !(await listening(page))) bad('the second press ended the conversation')
  },
  'voice: coming back, Interrupt over the welcome listens': async (page, bad) => {
    page.behave({ seconds: 6 })
    await visit(page, pathFor.voice())
    await enter(page, SURFACES.voice.box, "How's revenue this week?")
    await until(async () => (await thread(page)).length >= 2)
    await page.evaluate(() => document.querySelector('#app').__vue_app__.config.globalProperties.$router.push('/accounts/2000290/dashboard'))
    await settle(page, 1200)
    await page.evaluate(() => document.querySelector('#app').__vue_app__.config.globalProperties.$router.push('/accounts/2000290/da-vinci/experience'))
    if (!(await until(async () => (await sounding(page)) > 0, 9000))) return // no welcome over a conversation: nothing to interrupt
    await page.getByRole('button', { name: 'Interrupt' }).last().click()
    if (!(await until(() => listening(page), 2500))) bad('it does not listen')
  },
  'ways: on a phone, what a chart and a journey open is on screen': async (page, bad) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await drawer(page)
    await ask(page, 'drawer', 'Create an abandoned cart journey')
    await page.locator('.copilot-drawer').getByRole('button', { name: 'Open in journey wizard' }).last().click()
    await until(() => page.url().includes('/journeys'))
    if (!(await until(async () => !(await store(page, 'copilot', (s) => s.isOpen)), 3000))) bad('the journey wizard is behind the panel')
  },
  'ways: another account and back keeps the address of the conversation': async (page, bad) => {
    await visit(page, pathFor.full())
    await ask(page, 'full', 'Take me to orders')
    await until(() => /copilot\/c_/.test(page.url()))
    const first = page.url()
    const to = (id) => page.evaluate((id) => document.querySelector('#app').__vue_app__.config.globalProperties.$router.push(`/accounts/${id}/da-vinci/copilot`), id)
    await to('2000291'); await settle(page, 700); await to('2000290'); await settle(page, 700)
    if (page.url() !== first) bad(`the address is ${new URL(page.url()).pathname}`)
    await page.reload(); await page.waitForSelector('.davinci-copilot'); await settle(page, 700)
    if ((await thread(page)).length < 2) bad('a refresh empties the screen')
  },
  'jobs: a coupon is there after a refresh': async (page, bad) => {
    await drawer(page)
    await ask(page, 'drawer', 'Create a coupon for 12.75% off, code KEPT12')
    await press(page, 'Create coupon')
    await settle(page, 600)
    await page.reload(); await settle(page, 1500)
    const kept = await store(page, 'commerce', (s) => s.promotions.find((p) => p.code === 'KEPT12')?.value)
    if (kept !== 12.75) bad(`after a refresh the coupon is ${kept ?? 'gone'}`)
  },
  'voice: Enter held on Interrupt goes on listening': async (page, bad) => {
    page.behave({ seconds: 6 })
    await visit(page, pathFor.voice())
    await until(() => listening(page), 12_000)
    await page.evaluate(() => window.__voice.say("How's revenue this week?"))
    await until(async () => (await page.getAttribute('.dvx', 'data-orb-state')) === 'speaking')
    await page.getByRole('button', { name: 'Interrupt' }).last().focus()
    // Held for a second: the browser sends the key again and again.
    for (let i = 0; i < 12; i++) { await page.keyboard.down('Enter'); await settle(page, i ? 60 : 400) }
    await page.keyboard.up('Enter')
    await settle(page, 700)
    if ((await page.getAttribute('.dvx', 'data-live')) !== 'true' || !(await listening(page))) bad('the held key ended the conversation')
  },
  'voice: Tap to talk pressed twice starts listening': async (page, bad) => {
    await visit(page, pathFor.voice())
    await until(() => listening(page), 12_000)
    await page.getByRole('button', { name: 'End conversation' }).last().click()
    await settle(page, 900)
    const at = await page.locator('.dvx__centermic').first().boundingBox()
    for (let i = 0; i < 2; i++) { await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2); await settle(page, 150) }
    if (!(await until(() => listening(page), 4000))) bad('the second press ended it again')
  },
  'facts: stock is counted once, by product': async (page, bad) => {
    let told = ''
    page.on('request', (r) => { if (r.url().endsWith('/api/gemini')) told = r.postDataJSON().context })
    page.behave({ gemini: 'say', answer: { reply: 'Noted.', speech: 'Noted.' } })
    await drawer(page)
    await ask(page, 'drawer', 'How do I grow my business?')
    const out = await store(page, 'commerce', (s) => s.products.filter((p) => p.status !== 'Archived' && p.inventory === 0).length)
    if (!told.includes(`products out of stock: ${out}:`)) bad('the products out of stock are not counted')
    if (/\bSKUs?\b/.test(told)) bad('a second count, by size and color, is beside it')
  },
  'design system: Enter sends the question': async (page, bad) => {
    page.behave({ gemini: 'say', answer: { reply: 'Noted.', speech: 'Noted.' } })
    await visit(page, `/accounts/${2000290}/design-system`)
    await page.getByRole('button', { name: 'Ask Da Vinci' }).first().click()
    const box = page.getByRole('textbox', { name: 'Ask about the design system' })
    await box.fill('Are we replacing LiquidSky?')
    await box.press('Enter')
    if (!(await until(() => page.getByText('Noted.').count(), 4000))) bad('nothing was sent')
  },
  'phone: the user menu fits beside the trial chip': async (page, bad) => {
    for (const width of [390, 375, 360, 344, 320]) {
      await page.setViewportSize({ width, height: 844 })
      await visit(page, `${pathFor.page()}?plg=trial-d12`)
      await settle(page, 800)
      const at = await page.evaluate(() => { const box = document.querySelector('.user-pill')?.getBoundingClientRect(); return { left: box?.left, right: box?.right } })
      if (!at.right || at.right > width || at.right - at.left < 26) bad(`the user menu is at ${Math.round(at.left)}–${Math.round(at.right)} of ${width}`)
    }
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
    problems.push(...page.heard.filter((line) => !page.expected?.test(line)).map((line) => `console: ${line}`))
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
