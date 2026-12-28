/**
 * Thirteen things a merchant does with Da Vinci, start to finish, each by voice, by typing and by keyboard, at
 * three sizes, in light and dark. "By voice" asks aloud; what must be pressed (a name, Open, Apply, Save) is pressed.
 *   --flow=create     one of them         --by=voice | typing | keys
 *   --size=phone      --theme=dark        default: typing, desktop, light
 *   --all             every combination (234 walks, some minutes)
 *   --shots           a picture at the end of every walk, also of those that went well
 */
import { arg } from '../lib.mjs'
import { keep, laneOf, launch, MAIN, openPage, pathFor, pool, SIZES, store, SURFACES, visit, wordsOf } from './lib.mjs'
import { factsOf, revenueOf } from './facts.mjs'

class Stop extends Error {}
class Walk {
  constructor(page, by) { Object.assign(this, { page, by, on: 'voice', problems: [] }) }
  wrong(what) { this.problems.push(what) }
  count() { return store(this.page, 'copilot', (s) => s.messages.length) }
  async until(look, what, most = 9000) {
    const from = Date.now()
    while (Date.now() - from < most) { if (await look()) return; await this.page.waitForTimeout(50) }
    throw new Stop(what)
  }
  /** Presses a control: a click or a tap, or Enter once the keyboard is on it. */
  async press(target, what) {
    const control = typeof target === 'string' ? this.page.locator(target).first() : target.first()
    await control.waitFor({ state: 'visible', timeout: 8000 }).catch(() => { throw new Stop(`${what ?? target} is not there`) })
    if (this.by !== 'keys') return control.click({ timeout: 5000 }).catch((e) => { throw new Stop(`${what ?? target} cannot be pressed: ${e.message.split('\n').at(-1).slice(0, 90)}`) })
    await control.focus()
    if (!(await control.evaluate((el) => el === document.activeElement || el.contains(document.activeElement)))) this.wrong(`${what ?? target} takes no keyboard focus`)
    await this.page.keyboard.press('Enter')
  }
  button(name) { return this.page.getByRole('button', { name }).filter({ visible: true }) }
  /** Opens the drawer the way a person does. */
  async openDrawer() {
    this.on = 'drawer'
    if (await store(this.page, 'copilot', (s) => s.isOpen)) return
    await this.press('.assistant-pill', 'the Da Vinci button')
    await this.press(this.page.locator('.um-item', { hasText: 'Co-pilot' }), 'Co-pilot in the menu')
    await this.page.waitForSelector('.copilot-drawer .dv-composer__input', { state: 'visible' })
  }
  /** A page Da Vinci opened: beside it where there is room, and on its own where the panel would cover it. */
  async arrive(part) {
    await this.at(part)
    const narrow = await store(this.page, 'copilot', (s) => s.overlays)
    await this.until(async () => (await store(this.page, 'copilot', (s) => s.isOpen)) !== narrow, narrow ? 'the page is behind the panel' : 'Da Vinci does not come along')
    await this.page.waitForTimeout(400)
    await this.openDrawer()
  }
  /** Asks, waits for the whole answer and returns it. */
  async ask(text) {
    const { box, busy } = SURFACES[this.on]
    const before = await this.count()
    if (this.by === 'voice') {
      if (this.on !== 'voice') await this.page.click(`${box.split(' ')[0]} button[aria-label="Start voice input"]`)
      await this.until(() => this.page.evaluate(() => !!window.__voice.active), `does not listen for "${text}"`)
      await this.page.evaluate((words) => window.__voice.say(words), text)
    } else {
      await this.page.fill(box, text)
      if (this.by === 'keys') await this.page.press(box, 'Enter')
      else await this.press(`${box.split(' ')[0].replace('.dvx__input', '.dvx')} button[aria-label="Send"]`, 'Send')
    }
    await this.until(async () => (await this.count()) > before + 1 && !(await this.page.locator(busy).count()), `no answer to "${text}"`, 15_000)
    await this.page.waitForTimeout(100)
    const all = await store(this.page, 'copilot', (s) => JSON.parse(JSON.stringify(s.messages)))
    const answers = all.slice(all.map((m) => m.role).lastIndexOf('user') + 1)
    return { lane: laneOf(answers), text: wordsOf(answers), answers }
  }
  async expect(text, lane, ...patterns) {
    const got = await this.ask(text)
    if (lane && got.lane !== lane) this.wrong(`"${text}" is answered by ${got.lane}, not ${lane}`)
    for (const pattern of patterns) if (!(pattern instanceof RegExp ? pattern.test(got.text) : got.text.includes(pattern))) this.wrong(`"${text}" does not say ${pattern}`)
    return got
  }
  async at(part, what) { await this.until(async () => this.page.url().includes(part), what ?? `does not get to ${part}`) }
  async see(pattern, what) { await this.until(() => this.page.getByText(pattern).filter({ visible: true }).first().isVisible().catch(() => false), what ?? `${pattern} is not on screen`) }
}

const FLOWS = {
  'first visit': { firstVisit: true, async run(w) {
    await visit(w.page, pathFor.voice())
    await w.page.locator('input').first().fill('Sarah')
    await w.press(w.button(/Talk to Da Vinci/), 'Talk to Da Vinci')
    await w.see(/Hi Sarah/)
    await w.until(() => w.page.evaluate(() => !!window.__voice.active), 'does not listen after the greeting')
    await w.expect("How's revenue this week?", 'revenue')
    await w.press(w.button('Go to dashboard'), 'Go to dashboard')
    await w.at('/dashboard')
  } },
  'a conversation': { async run(w) {
    await visit(w.page, pathFor.voice())
    await w.expect("How's revenue this week?", 'revenue')
    w.page.behave({ seconds: 4 })
    await w.expect('Take me to orders', 'place')
    if (w.by === 'voice') {
      await w.press(w.button('Interrupt').last(), 'Interrupt')
      await w.until(() => w.page.evaluate(() => !!window.__voice.active), 'does not listen after Interrupt', 1500)
      w.page.behave({ seconds: 0.2 })
      await w.page.evaluate(() => window.__voice.say("Thanks, that's all"))
      await w.until(async () => (await w.page.getAttribute('.dvx', 'data-live')) === 'false', 'goes on after a goodbye')
    }
    await w.press(w.button('Start a new chat'), 'New chat')
    await w.until(async () => (await w.count()) === 0, 'New chat keeps the old one')
  } },
  'business questions': { async run(w) {
    await visit(w.page, pathFor.page())
    const facts = await factsOf(w.page)
    await w.openDrawer()
    await w.expect("How's revenue this week?", 'revenue', revenueOf(facts, ['2026-12-18', '2026-12-24']).revenue)
    await w.expect('What were my sales last month?', 'revenue', revenueOf(facts, ['2026-11-01', '2026-11-30']).revenue)
    await w.expect('What are my top selling products?', 'advisor', ...facts.topProducts)
    await w.expect('How did my last campaign perform?', 'advisor', facts.lastCampaign[0])
  } },
  'orders and the day': { async run(w) {
    await visit(w.page, pathFor.page())
    const facts = await factsOf(w.page)
    const state = (number) => store(w.page, 'commerce', (s, n) => { const o = s.orders.find((x) => x.orderNumber === n); return `${s.shownFulfillmentOf(o).status} ${s.shownFulfillmentOf(o).tracking?.number ?? ''}`.trim() }, number)
    await w.openDrawer()
    await w.expect('What needs my attention today?', 'job', facts.toSend[0], facts.toAnswer[0])
    await w.press(w.button(/tickets new or open/), 'the tickets of the answer')
    await w.arrive('/tickets')
    if (!/status=New&status=Open/.test(w.page.url())) w.wrong('Tickets opens on others than it counted')
    await w.press(w.button(/orders to ship/), 'the orders of the answer')
    await w.arrive('/orders')
    const before = await state('#128874')
    await w.expect('Mark order 128874 as shipped with UPS', 'job', '#128874', 'UPS')
    if ((await state('#128874')) !== before) w.wrong('it is marked before the button is pressed')
    await w.press(w.button('Mark as shipped').last(), 'Mark as shipped')
    await w.until(async () => /^Shipped 1Z/.test(await state('#128874')), 'the order is not marked as shipped')
    await w.page.waitForTimeout(700) // the second click of a double-click is no Undo
    await w.press(w.button('Undo').last(), 'Undo')
    await w.until(async () => (await state('#128874')) === before, 'Undo does not bring it back')
    await w.expect('Mark orders 128874, 128873 and 128871 as shipped', 'job', /3 orders/)
    await w.press(w.button('Mark 3 as shipped').last(), 'Mark 3 as shipped')
    await w.until(async () => /^Shipped/.test(await state('#128871')), 'the three are not marked')
    await w.expect('What needs my attention today?', 'job', String(Number(facts.toSend[0]) - 3))
  } },
  'products and stock': { async run(w) {
    const glide = () => store(w.page, 'commerce', (s) => { const p = s.products.find((p) => p.id === 1003); return { price: p.price, hidden: !!p.hiddenFromStorefront, texas: s.productStock(p)['Retail Hub - TX'] ?? 0 } })
    await visit(w.page, pathFor.page())
    await w.openDrawer()
    await w.expect('How many Glide 350 do we have in stock?', 'job', '262', 'Main Warehouse - FL')
    // "It" is the product just shown, from here on.
    await w.expect('put it at $429', 'job', '$449', '$429')
    if ((await glide()).price !== '449.00') w.wrong('the price changes before the button is pressed')
    await w.press(w.button('Change price').last(), 'Change price')
    await w.until(async () => (await glide()).price === '429.00', 'the price does not change')
    await w.page.waitForTimeout(800) // the second click of a double-click is no Undo
    await w.press(w.button('Undo').last(), 'Undo')
    await w.until(async () => (await glide()).price === '449.00', 'Undo does not bring the price back')
    await w.expect('move 10 to Texas', 'job', 'Retail Hub - TX')
    await w.press(w.button('Move 10 units').last(), 'Move 10 units')
    await w.until(async () => (await glide()).texas === 10, 'the stock does not move')
    await w.expect('hide it', 'job', /hidden/)
    await w.press(w.button('Hide product').last(), 'Hide product')
    await w.until(async () => (await glide()).hidden, 'the product is not hidden')
    await w.expect('Make a draft order for Northside Tire with 4 cabin air filters', 'job', 'Northside Tire & Brake', '$75.95')
    await w.press(w.button('Save as draft').last(), 'Save as draft')
    await w.page.waitForTimeout(800)
    await w.press(w.button('Open draft').last(), 'Open draft')
    await w.at('/orders/drafts/')
    await w.see(/Cabin Air Filter/)
  } },
  marketing: { async run(w) {
    const look = () => store(w.page, 'campaigns', (s, _more, stores) => ({ journey: s.journeys.find((j) => j.id === 1).status, texts: stores.get('sms').smsCampaigns.length, gold: stores.get('contacts').contacts.filter((c) => c.tags.includes('Gold')).length }))
    await visit(w.page, pathFor.page())
    await w.openDrawer()
    await w.expect('Pause the welcome journey', 'job', 'Welcome Series', '4,201')
    const before = await look()
    if (before.journey !== 'Active') w.wrong('the journey is paused before the button is pressed')
    await w.press(w.button('Pause journey').last(), 'Pause journey')
    await w.until(async () => (await look()).journey === 'Paused', 'the journey is not paused')
    await w.page.waitForTimeout(800) // the second click of a double-click is no Undo
    await w.press(w.button('Undo').last(), 'Undo')
    await w.until(async () => (await look()).journey === 'Active', 'Undo does not start it again')
    await w.expect('Compare my last two campaigns', 'job', 'Last Order Dates for Holiday Delivery', 'VIP Thank-You', '$58,121', '91.2%')
    await w.expect('Draft a text message for my VIPs about the winter sale', 'job', 'Winter Sale', '312', 'STOP')
    await w.press(w.button('Save as draft').last(), 'Save as draft')
    await w.until(async () => (await look()).texts === before.texts + 1, 'the text is not saved')
    await w.expect('Tag my VIPs as Gold', 'job', '312', 'Gold')
    await w.press(w.button('Tag 312 contacts').last(), 'Tag 312 contacts')
    await w.until(async () => (await look()).gold === before.gold + 312, 'the tag is not on them')
    await w.expect('Export my lapsed buyers', 'job', '4,201')
    await Promise.all([w.page.waitForEvent('download', { timeout: 8000 }).catch(() => w.wrong('no file is downloaded')), w.press(w.button('Download file').last(), 'Download file')])
    await w.page.waitForTimeout(800)
    await w.press(w.button('Open draft').last(), 'Open draft')
    await w.at('/sms_campaigns/new')
  } },
  service: { async run(w) {
    const look = () => store(w.page, 'tickets', (s) => ({ with: s.find(1519).assignee, status: s.find(1517).status, box: s.drafts[1523]?.body ?? '', sent: s.find(1523).thread.length }))
    await visit(w.page, pathFor.page())
    await w.openDrawer()
    await w.expect('Summarize ticket 1523', 'job', '#1523', 'Rohan Bhatia', 'refunded in full')
    const before = await look()
    await w.expect('Draft a reply to ticket 1523', 'job', 'Hi Rohan', 'refunded in full')
    if ((await look()).box) w.wrong('the reply is in the box before the button is pressed')
    await w.press(w.button('Put in reply box').last(), 'Put in reply box')
    await w.until(async () => (await look()).box.startsWith('Hi Rohan'), 'the reply is not in the box')
    if ((await look()).sent !== before.sent) w.wrong('something was sent')
    await w.expect('Assign ticket 1519 to Priya', 'job', '#1519', 'Priya Shah')
    await w.press(w.button('Assign ticket').last(), 'Assign ticket')
    await w.until(async () => (await look()).with === 'Priya Shah', 'the ticket is not with Priya')
    await w.page.waitForTimeout(800) // the second click of a double-click is no Undo
    await w.press(w.button('Undo').last(), 'Undo')
    await w.until(async () => (await look()).with === before.with, 'Undo does not give it back')
    await w.expect('Close ticket 1517', 'job', '#1517', 'no answer')
    await w.press(w.button('Close ticket').last(), 'Close ticket')
    await w.until(async () => (await look()).status === 'Closed', 'the ticket is not closed')
    await w.page.waitForTimeout(800)
    await w.press(w.button('Open ticket').last(), 'Open ticket')
    await w.at('/tickets/1517')
  } },
  accounts: { async run(w) {
    const look = () => store(w.page, 'subscriptions', (s) => Object.fromEntries(s.contracts.map((c) => [c.number, `${c.status} ${c.nextChargeOn}`])))
    await visit(w.page, pathFor.page())
    await w.openDrawer()
    const before = await look()
    await w.expect("Skip Emma's next delivery", 'job', 'Emma Collins', 'will be skipped')
    if ((await look())['S-1001'] !== before['S-1001']) w.wrong('it is skipped before the button is pressed')
    await w.press(w.button('Skip delivery').last(), 'Skip delivery')
    await w.until(async () => (await look())['S-1001'] !== before['S-1001'], 'the delivery is not skipped')
    await w.page.waitForTimeout(800) // the second click of a double-click is no Undo
    await w.press(w.button('Undo').last(), 'Undo')
    await w.until(async () => (await look())['S-1001'] === before['S-1001'], 'Undo does not put it back')
    await w.expect('Who owes us money?', 'job', 'unpaid', 'Northside')
    await w.expect('Any applications waiting?', 'job', 'Open applications')
    await w.expect("Cancel Emma's subscription", 'job', 'at the cancellation')
    await w.press(w.button('Review the cancellation').last(), 'Review the cancellation')
    await w.at('/subscriptions/subscribers/')
    await w.see('Cancel this subscription?', 'the cancellation is not open')
    if ((await look())['S-1001'] !== before['S-1001']) w.wrong('it was cancelled')
  } },
  create: { async run(w) {
    await visit(w.page, pathFor.page())
    await w.openDrawer()
    const before = await store(w.page, 'contacts', (s) => s.segments.length)
    const segment = await w.expect('Create a segment of customers who spent over $700', 'segment', /700/)
    const card = segment.answers.at(-1).componentData[0].props.cards[0].props
    await w.press(w.button(/Save Segment/), 'Save Segment')
    await w.until(async () => (await store(w.page, 'contacts', (s) => s.segments.length)) === before + 1, 'the segment is not saved')
    const saved = await store(w.page, 'contacts', (s) => { const x = s.segments.find((e) => /700|High-value/.test(e.name + e.description)); return x && { name: x.name, count: x.count, rules: !!x.nextGen } })
    if (saved?.name !== card.name || saved?.count !== card.estimatedSize || !saved?.rules) w.wrong(`saved ${JSON.stringify(saved)}, said ${card.name}, ${card.estimatedSize}`)
    await w.press(w.button('Open segments'), 'Open segments')
    await w.at('/segments')
    await w.see(card.name, 'the saved segment is not in the list')
    await w.arrive('/segments')
    await w.expect('Add a revenue chart to my dashboard', 'widget')
    await w.press(w.button('Add widget'), 'Add widget')
    await w.press(w.button('Add to dashboard'), 'Add to dashboard')
    await w.see('Added', 'the chart is not added')
    await w.expect('Draft a flash sale campaign for my VIP customers', 'campaign', /VIP/)
    await w.press(w.button('Continue with a draft'), 'Continue with a draft')
    await w.press(w.button('Review editable draft'), 'Review editable draft')
    await w.at('/campaigns')
    await w.until(() => w.page.evaluate(() => [...document.querySelectorAll('main input')].some((el) => /Flash Sale/.test(el.value))), 'the campaign page does not open the draft')
    await w.openDrawer()
    await w.expect('Create an abandoned cart journey', 'journey', /cart/i)
    await w.press(w.button('Open in journey wizard'), 'Open in journey wizard')
    await w.at('/journeys')
  } },
  'draft a product': { async run(w) {
    await visit(w.page, `/commerce/${MAIN}/products`)
    const credits = () => store(w.page, 'catalogCopilot', (s) => s.wallet.used)
    const before = await credits()
    await w.press(w.page.locator('main').getByRole('button', { name: /Create with Da Vinci/ }), 'Create with Da Vinci')
    w.on = 'drawer'
    await w.ask("Men's trail running shoe")
    await w.ask('Set the price to $129')
    if ((await credits()) !== before) w.wrong('a draft costs credits before it is applied')
    await w.press(w.button('Apply to form'), 'Apply to form')
    await w.at('/products/new')
    await w.until(() => w.page.evaluate(() => [...document.querySelectorAll('main input')].some((el) => /shoe/i.test(el.value))), 'the form is not filled')
    await w.until(async () => (await credits()) === before + 10, 'the draft is not charged once applied')
    if ((await store(w.page, 'commerce', (s) => s.products.some((p) => /trail running shoe/i.test(p.name))))) w.wrong('the product is saved without Save')
    await w.openDrawer()
    await w.ask('Actually a leather wallet')
    await w.press(w.button('Discard'), 'Discard')
    await w.see(/Discarded/)
    if ((await credits()) !== before + 10) w.wrong('Discard costs credits')
  } },
  'the way to a page': { async run(w) {
    await visit(w.page, pathFor.voice())
    await w.expect('Take me to orders', 'place', /Sales Orders/)
    if (!w.page.url().includes('da-vinci')) w.wrong('it left before Open was pressed')
    await w.press(w.button('Open Sales Orders'), 'Open Sales Orders')
    await w.arrive('/orders')
    await w.expect('Where is the audit log?', 'place')
    await w.press(w.button('Open Audit Log'), 'Open Audit Log')
    await w.arrive('/audit')
    await w.expect('Show me the profit tour', 'tour')
    await w.press(w.button('Start the Profit tour'), 'Start the Profit tour')
    await w.see(/1 of 5|Step 1/i, 'the tour does not start')
  } },
  'a locked page': { account: '2000292', async run(w) {
    await visit(w.page, pathFor.page('2000292'))
    await w.openDrawer()
    await w.expect('Take me to orders', 'place', /Commerce Cloud/)
    if (await w.button('Open Sales Orders').count()) w.wrong('offers to open a locked page')
    await w.expect("How's revenue this week?", 'revenue', /Commerce/)
    await w.expect('Create a segment of customers who spent over $500', 'segment')
  } },
  'follow-ups': { async run(w) {
    await visit(w.page, pathFor.page())
    await w.openDrawer()
    await w.expect('Create a journey', 'journey')
    await w.expect('Abandoned cart', 'journey', /cart/i)
    await w.expect("How's revenue this week?", 'revenue')
    await w.expect('Create a segment of nice people', 'segment', /Who should be in it/)
    await w.ask('never mind')
    const html = await w.ask('<img src=x onerror="window.__hit=1"> revenue this week')
    if (html.lane !== 'revenue') w.wrong('pasted HTML hides the question')
    if (await w.page.evaluate(() => window.__hit)) w.wrong('pasted HTML runs')
    await w.ask(`${'We had a busy year. '.repeat(150)}What should I do next?`)
    const wide = await w.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    if (wide > 1) w.wrong(`the page scrolls ${wide}px sideways`)
  } },
  'moving about': { async run(w) {
    await visit(w.page, pathFor.voice())
    await w.expect("How's revenue this week?", 'revenue')
    await w.press(w.button('Go to dashboard'), 'Go to dashboard')
    await w.at('/dashboard')
    await w.openDrawer()
    await w.see(/Revenue is/, 'the conversation did not come along to the drawer')
    await w.expect('Add a product called Trail Lamp for $49', 'product')
    await visit(w.page, pathFor.full())
    // On a narrow window the history opens from a button.
    if (await w.button('Conversations').count()) await w.press(w.button('Conversations'), 'Conversations')
    await w.see(/How's revenue this week/, 'the conversation is not in the history after a refresh')
    await w.press(w.button(/^How's revenue this week/), 'the conversation in the list')
    w.on = 'full'
    await w.until(async () => (await w.count()) >= 4, 'the conversation does not reopen')
    await w.at('/copilot/c_', 'the address does not follow the conversation')
    await w.page.reload()
    await w.page.waitForSelector('.davinci-copilot')
    await w.until(async () => (await w.count()) >= 4, 'the conversation is lost by a refresh')
    await w.press(w.button(/Start new chat/), 'Start new chat')
    await w.expect('Take me to orders', 'place')
    await store(w.page, 'accounts', (s) => { s.switchTo ? s.switchTo('2000291') : (s.activeId = '2000291') })
    await visit(w.page, pathFor.full('2000291'))
    if (await w.page.getByText('Take me to orders').filter({ visible: true }).count()) w.wrong('another account shows this account’s conversations')
  } },
  failure: { async run(w) {
    await visit(w.page, pathFor.page())
    await w.openDrawer()
    for (const [behave, pattern] of [[{ gemini: '429' }, /busy/i], [{ gemini: '500' }, /offline/i], [{ gemini: 'empty' }, /offline|busy/i], [{ gemini: 'broken' }, /offline|busy/i], [{ gemini: 'page' }, /offline|busy/i]]) {
      w.page.behave(behave)
      await w.expect('How do I get more repeat customers?', 'advisor', pattern)
    }
    await w.page.context().setOffline(true)
    await w.expect('How do I get more repeat customers?', 'advisor', /offline/i)
    await w.page.context().setOffline(false)
    w.page.behave({ gemini: 'say', wait: 3000, answer: { reply: 'Late.', speech: 'Late.' } })
    if (w.by !== 'voice') {
      await w.page.fill('.copilot-drawer .dv-composer__input', 'How do I grow?')
      await w.page.press('.copilot-drawer .dv-composer__input', 'Enter')
      await w.press(w.button('Stop generating'), 'Stop')
      await w.page.waitForTimeout(3200)
      if ((await store(w.page, 'copilot', (s) => s.messages.at(-1).text)) === 'Late.') w.wrong('a stopped answer still arrives')
    }
    w.page.behave({ seconds: 0.05 })
    await w.expect("How's revenue this week?", 'revenue')
  } },
  'by ear and keyboard': { async run(w) {
    await visit(w.page, pathFor.page())
    await w.openDrawer()
    await w.until(() => w.page.evaluate(() => document.activeElement?.matches('.copilot-drawer .dv-composer__input')), 'opening Da Vinci does not put the keyboard in the message box', 2500)
    const said = w.page.evaluate(() => new Promise((done) => {
      const log = document.querySelector('.copilot-drawer [role="log"]')
      const seen = []
      new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) if (n.textContent) seen.push(n.textContent) }).observe(log, { childList: true, subtree: true })
      setTimeout(() => done(seen.join(' ')), 4000)
    }))
    await w.ask('Take me to orders')
    if (!/Sales Orders/.test(await said)) w.wrong('the answer is not announced')
    await w.page.locator('.copilot-drawer .dv-composer__input').focus()
    await w.page.keyboard.press('Escape')
    await w.until(async () => !(await store(w.page, 'copilot', (s) => s.isOpen)), 'Escape does not close Da Vinci')
    await w.until(() => w.page.evaluate(() => !!document.activeElement && document.activeElement !== document.body && !document.activeElement.closest('.copilot-drawer')), 'the keyboard is lost after closing', 2000)
    await visit(w.page, pathFor.voice())
    w.on = 'voice'
    await w.until(() => w.page.evaluate(() => !!window.__voice.active), 'does not listen')
    const live = await w.page.evaluate(() => [...document.querySelectorAll('.dvx [aria-live], .dvx [role="status"], .dvx [role="log"], .dvx [role="alert"]')].length)
    if (!live) w.wrong('nothing on the voice page is announced')
    await w.expect("How's revenue this week?", 'revenue')
    await w.page.locator('.dvx__input').focus()
    await w.page.keyboard.press('Escape')
    await w.page.keyboard.press('Escape')
    await w.at('/dashboard', 'Escape does not leave the voice page')
  } },
}

const all = process.argv.includes('--all')
const flows = Object.keys(FLOWS).filter((name) => name.includes(arg('flow', '')))
const bys = all ? ['voice', 'typing', 'keys'] : arg('by', 'typing').split(',')
const sizes = all ? Object.keys(SIZES) : arg('size', 'desktop').split(',')
const themes = all ? ['light', 'dark'] : arg('theme', 'light').split(',')
const walks = flows.flatMap((flow) => bys.flatMap((by) => sizes.flatMap((size) => themes.map((theme) => ({ flow, by, size, theme })))))

const browser = await launch()
const results = []
const started = Date.now()
await pool(walks, Number(arg('at-once', 5)), async ({ flow, by, size, theme }) => {
  const { run, ...needs } = FLOWS[flow]
  const page = await openPage(browser, { size, theme, behave: { seconds: 0.2 }, ...needs })
  const walk = new Walk(page, by)
  let finished = true
  try { await run(walk) } catch (error) { finished = false; walk.wrong(error instanceof Stop ? error.message : `the walk broke: ${error.message.split('\n')[0]}`) }
  const name = `${flow} · ${by} · ${size} · ${theme}`
  if (walk.problems.length || process.argv.includes('--shots')) await page.screenshot({ path: `${process.env.DAVINCI_SHOTS ?? '/tmp'}/walk-${name.replace(/[^a-z]+/gi, '-')}.png` }).catch(() => {})
  results.push({ name, finished, problems: [...walk.problems, ...page.heard.map((line) => `console: ${line}`)] })
  await page.context().close()
})
await browser.close()
results.sort((a, b) => a.name.localeCompare(b.name))
keep(`walks${all ? '-all' : ''}`, results)
const bad = results.filter((r) => r.problems.length)
console.log(`walks: ${results.length} in ${Math.round((Date.now() - started) / 1000)}s, ${results.filter((r) => !r.finished).length} not finished, ${bad.length} to look at`)
for (const r of bad) console.log(`  ${r.name}: ${r.problems.join('; ').slice(0, 300)}`)
