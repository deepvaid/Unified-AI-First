/**
 * What is new in the prototype, end to end, in one narrated film: profit on the dashboard,
 * each cost as a share of revenue, the Profit report's Overview and percentages, the menu
 * with B2B under Commerce, Live View's map, Da Vinci taking you to any page, and the guided
 * tours for Marketplaces, Subscriptions and Profit. About six minutes. The film before this
 * one (the link, Profit, marketplaces, subscriptions and the B2B tour) is in git history;
 * the films `subscriptions`, `trade`, `hallonvik` and `marketplace` stay the reference for
 * each flow.
 * `npm run demo:film -- --film=whats-new` (after `npm run build`; the voice needs
 * GEMINI_API_KEY, `--silent` films it without).
 */
const FAST = process.argv.includes('--fast')

/** What the film says, in order. A line's number here is its number for `--revoice`. */
export const narration = {
  intro: 'Here is what is new in the Maropost prototype since this morning. Six changes, shown end to end.',
  dash: 'First, profit on the dashboard. Open Maropost, and the Overview now leads with profit for the month so far.',
  attention: 'At the top, what needs attention: four products are running low on stock, and returning customers are spending more.',
  kpis: 'Then net revenue, gross margin, contribution profit and returning-customer revenue, each against the same days last month.',
  dollar: 'Second, where each dollar goes. Every cost is its own share of net revenue: goods, payment fees, marketplace fees, shipping and marketing.',
  dollarLeft: 'What is left is contribution profit, before fixed costs and tax.',
  category: 'Beside it, where the profit comes from, category by category, with each one’s margin.',
  breakeven: 'Break-even shows how far the month has come against its fixed costs, and where it is on pace to finish.',
  watch: 'And a watch list: low stock, slow stock, the refund rate, orders not yet sent, and what the ads bring back.',
  widgets: 'These are ordinary dashboard widgets. Resize them, move them, remove them, or add them again.',
  report: 'The Profit report now opens on the same view, with the month’s fixed costs one click away.',
  statement: 'The statement has its own tab. Every line shows its amount and its share of revenue, down to net income as a margin.',
  sample: 'Sample operating costs and a tax rate are already in, so net income shows on a first visit. Change them, or clear them.',
  channels: 'By sales channel, each cost shows its share under its amount, so the channels compare at a glance.',
  menu: 'Third, the menu. The products now run in the product order: Commerce, Retail, Marketing, Service, Merchandise, Maropay and Da Vinci AI.',
  menuB2B: 'Commerce has its own B2B group: Wholesale Applications, with how many are waiting, and Price Lists. And each group in a menu shows its name.',
  live: 'Fourth, Live View. Its map draws again, from outlines kept in the app, so it needs no outside map service.',
  way: 'Fifth, Da Vinci takes you where you want to go. Ask in your own words.',
  wayCard: 'It says where the page is, and offers a button. Nothing moves until you press it.',
  wayDocked: 'The page opens with Da Vinci beside it, saying what the page is for.',
  wayProfit: 'Ask again from there. Where do I see profit by channel? It points at Profit, and offers the Profit tour as well.',
  wayTwo: 'When two pages fit what you asked, it offers both.',
  tours: 'And sixth, three more guided tours. Ask Da Vinci to show you around, and it lists all four.',
  mpStart: 'Here is the Marketplaces tour. A small card leads the way, page by page.',
  mpIssue: 'eBay has rejected three listings, so the channel shows a sync issue.',
  mpRetry: 'Each rejected listing says what to fix. Retry sends them to eBay again.',
  mpOrders: 'Amazon’s orders arrive as Maropost orders. Tracking goes back, and returns come in.',
  mpConnect: 'And another marketplace connects in a few steps, through Marketplace Maximizer.',
  subAsk: 'Ask how subscriptions work, and Da Vinci offers the Subscriptions tour.',
  subKit: 'It starts on the store: a starter kit sold on a plan, which renews as refills.',
  subPlans: 'Then the plans behind it, and every subscriber, with the renewals that failed and why.',
  subFix: 'A failed renewal opens with what went wrong, and what to do about it.',
  subShopper: 'On the store, the shopper manages their own subscription: skip, pause, quantity and address.',
  subSettings: 'And the merchant chooses what shoppers may change.',
  profitTour: 'The Profit tour walks the report you saw earlier. Each tour has its own link, ready to send.',
  close: 'All of this is listed under What’s new, in the user menu, and it is on the main link today.',
}

export default function scenes({ page, ORIGIN, ACCOUNT, WIDTH, HEIGHT, pause, say, said, card, click, type, moveTo, go, closeMessages, startFilming }) {
  const L = narration
  const DAVINCI = `/accounts/${ACCOUNT}/da-vinci/experience`
  const PROFIT = `/accounts/${ACCOUNT}/analytics/profit`

  /** Waits until the window has stopped scrolling (a smooth scroll ends at its own pace). */
  const settle = () => page.evaluate(() => new Promise((resolve) => {
    let last = scrollY
    let still = 0
    const tick = () => {
      if (scrollY === last) still += 1
      else { still = 0; last = scrollY }
      if (still > 6) resolve(true)
      else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }))
  /** Scrolls the window smoothly until the element is in the middle of the screen. */
  async function show(target, after = 1000) {
    await target.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    await settle()
    await pause(after)
  }
  /** Scrolls the window smoothly until the element's top is `top` pixels below the top of the screen. */
  async function showAt(target, top, after = 1000) {
    await target.evaluate((el, y) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - y, behavior: 'smooth' }), top)
    await settle()
    await pause(after)
  }
  const toTop = async () => {
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
    await settle()
  }
  /** Rests the pointer just right of an element's words, without covering them. */
  async function pointAt(target) {
    await target.scrollIntoViewIfNeeded()
    await pause(250)
    const box = await target.evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      const { right, top, bottom } = range.getBoundingClientRect()
      return { right, top, bottom }
    })
    await page.mouse.move(box.right + 8, (box.top + box.bottom) / 2, { steps: FAST ? 2 : 30 })
  }
  /** Puts the pointer to one side, off what is being talked about. */
  const rest = (x = WIDTH - 80, y = HEIGHT / 2) => page.mouse.move(x, y, { steps: FAST ? 2 : 20 })
  /** Fades the caption out and waits for the fade, so it never sits over the next page. */
  async function hideCaption() {
    await page.evaluate(() => {
      document.getElementById('dv-caption')?.classList.remove('is-on')
      document.documentElement.classList.remove('dv-captioned')
    })
    await page.waitForTimeout(FAST ? 60 : 400)
  }
  /** To another page, once the line being spoken has ended, opening at its top. */
  async function visit(path, settleMs = 1400) {
    await said(300)
    await hideCaption()
    await closeMessages()
    await go(path, settleMs)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  }
  const button = (name, exact = true) => page.getByRole('button', { name, exact })
  /** Only what is on screen: the docked Da Vinci drawer stays mounted (off-screen, inert) beside the full page. */
  const seen = (selector) => page.locator(selector).filter({ visible: true })
  /** Types a request to Da Vinci and sends it. */
  async function ask(box, words) {
    await type(box, words, 300)
    await box.press('Enter')
  }
  /** The tour card's own buttons. */
  const tourButton = (name) => page.locator('.demo-tour-host').getByRole('button', { name, exact: true })
  /** The tour's next step, once the line being spoken has ended. */
  async function nextStep(arrived, label = 'Next') {
    await said(300)
    await hideCaption()
    await closeMessages()
    await click(tourButton(label), 300)
    if (arrived) await arrived.waitFor()
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await pause(900)
  }
  /** Closes Da Vinci's docked panel, if it is open: the tour's own card leads from here. */
  async function closeDocked() {
    // The drawer is always mounted; when it is put away it is off-screen and inert.
    const close = page.locator('.dv-panel__icon-btn[aria-label="Close"]:not([inert] *)').filter({ visible: true })
    if (await close.count()) await click(close.first(), 500)
  }
  /** Rests the pointer on the tour card's title, where the step is said. */
  const atCard = () => pointAt(page.locator('.demo-tour__title'))

  return [
    // ── Profit on the dashboard ──────────────────────────────────────────
    ['Title', async () => {
      // Da Vinci's voice has no service to ask while filming. The page is given quiet audio instead
      // (40 seconds of the stream it expects, longer than any scene stays), so it shows its words as it
      // does while it speaks, and never reaches the microphone a recording browser does not have.
      await page.route('**/api/tts', (route) => route.fulfill({ status: 200, contentType: 'audio/L16;rate=24000', body: Buffer.alloc(24000 * 2 * 40) }))
      // After a greeting, Da Vinci listens. A recording browser has no microphone, and the page would say so in
      // red; this one listens quietly and hears nothing, as a visitor's does while they type.
      await page.context().addInitScript(() => {
        class QuietRecognition {
          start() { setTimeout(() => this.onaudiostart?.(), 50) }
          stop() { this.onend?.() }
          abort() { this.onerror?.({ error: 'aborted' }); this.onend?.() }
        }
        window.SpeechRecognition = QuietRecognition
        window.webkitSpeechRecognition = QuietRecognition
      })
      await page.goto(`${ORIGIN}/?name=Ross`)
      await page.waitForLoadState('networkidle')
      await page.getByPlaceholder('First name').waitFor()
      await card('What’s new', 'Profit on the dashboard, each cost as a share of revenue, the menu, Live View, Da Vinci finding any page, and three more tours', 'Maropost prototype · 9 December, afternoon')
      await startFilming()
      await say('Merchant', L.intro, { caption: false })
      await pause(2500)
    }],

    ['Open Maropost', async () => {
      await say('Merchant', L.dash, { caption: 'Profit leads the dashboard’s Overview' })
      await pause(1600)
      const open = page.locator('.dv-visitor-welcome__option:not(.dv-visitor-welcome__option--recommended)')
      await moveTo(open)
      await pause(600)
      await click(open, 0)
      await page.getByRole('heading', { name: 'Where each dollar goes' }).first().waitFor()
      await rest()
      await pause(1800)
    }],

    ['What needs attention', async () => {
      await say('Merchant', L.attention, { caption: 'What needs attention, first' })
      await click(page.getByRole('button', { name: /things need your attention/ }), 600)
      await pointAt(page.getByText(/products have under 10 days of stock/).first())
      await pause(2400)
      await pointAt(page.getByText(/Returning-customer revenue is up/).first())
      await pause(1600)
      await said(200)
      await click(page.getByRole('button', { name: /things need your attention/ }), 600)
    }],

    ['The month so far', async () => {
      await say('Merchant', L.kpis, { caption: 'Each figure against the same days last month' })
      for (const name of ['Net revenue', 'Gross margin', 'Contribution profit', 'Returning-customer revenue']) {
        await pointAt(page.locator('main').getByRole('heading', { name, exact: true }).first())
        await pause(1100)
      }
      await pause(600)
    }],

    ['Where each dollar goes', async () => {
      const widget = page.locator('.v-card', { has: page.getByRole('heading', { name: 'Where each dollar goes' }) }).first()
      await said(200)
      await say('Merchant', L.dollar, { caption: 'Each cost as its own share of net revenue' })
      await showAt(widget, 70, 600)
      for (const name of ['Cost of goods', 'Payment fees', 'Marketplace fees', 'Shipping and packaging', 'Marketing']) {
        await pointAt(widget.getByText(name, { exact: true }).first())
        await pause(900)
      }
      await said(200)
      await say('Merchant', L.dollarLeft, { caption: 'What is left: contribution profit' })
      await pointAt(widget.getByText('Left as contribution profit', { exact: true }))
      await pause(2400)
    }],

    ['Where the profit comes from', async () => {
      const widget = page.locator('.v-card', { has: page.getByRole('heading', { name: 'Where your profit comes from' }) }).first()
      await said(200)
      await say('Merchant', L.category, { caption: 'Gross profit and margin by category' })
      await pointAt(widget.getByText('Electric Scooters', { exact: true }).first())
      await pause(1400)
      await pointAt(widget.getByText('Helmets', { exact: true }).first())
      await pause(1600)
    }],

    ['Break-even and the watch list', async () => {
      const breakeven = page.locator('.v-card', { has: page.getByRole('heading', { name: 'Break-even this month' }) }).first()
      const watch = page.locator('.v-card', { has: page.getByRole('heading', { name: 'Watch list' }) }).first()
      await said(200)
      await say('Merchant', L.breakeven, { caption: 'Break-even against the month’s fixed costs' })
      await showAt(breakeven, 90, 600)
      await pointAt(breakeven.getByText('On pace to finish at', { exact: true }))
      await pause(2400)
      await say('Merchant', L.watch, { caption: 'A watch list: stock, refunds, orders and ads' })
      for (const name of ['Low on stock', 'Slow stock', 'Refund rate', 'Orders overdue for dispatch', 'Marketing efficiency']) {
        await pointAt(watch.getByText(name, { exact: true }).first())
        await pause(900)
      }
    }],

    ['Ordinary widgets', async () => {
      await said(200)
      await toTop()
      await say('Merchant', L.widgets, { caption: 'Ordinary widgets: resize, move, remove, add' })
      await click(button('Actions for Where each dollar goes'), 900)
      await moveTo(page.getByRole('group', { name: 'Widget size' }))
      await pause(1800)
      await page.keyboard.press('Escape')
      await rest()
      await pause(1200)
    }],

    // ── The Profit report ────────────────────────────────────────────────
    ['The Profit report', async () => {
      await visit(PROFIT)
      await page.getByRole('tab', { name: 'Overview', selected: true }).waitFor()
      await say('Merchant', L.report, { caption: 'Profit opens on the same view' })
      await pointAt(page.getByRole('button', { name: 'Edit fixed costs' }))
      await pause(2600)
    }],

    ['Every line as a share', async () => {
      await said(200)
      await hideCaption()
      await click(page.getByRole('tab', { name: 'Statement' }), 1200)
      await say('Merchant', L.statement, { caption: 'Every line: its amount and its share of revenue' })
      const rows = page.locator('.profit-statement__rows')
      await showAt(rows, 120, 600)
      await pointAt(rows.locator('.ps-row__share').nth(1))
      await pause(1600)
      const net = rows.locator('.ps-row__share').last()
      await show(net, 400)
      await pointAt(net)
      await pause(2400)
    }],

    ['Sample costs', async () => {
      await said(200)
      await say('Merchant', L.sample, { caption: 'Sample costs and a tax rate are already in' })
      const costs = page.getByRole('heading', { name: 'Monthly operating costs' })
      await show(costs, 600)
      await pointAt(costs)
      await pause(1800)
      await moveTo(button('Clear'))
      await pause(1600)
    }],

    ['By sales channel', async () => {
      await said(200)
      await toTop()
      await say('Merchant', L.channels, { caption: 'Each cost’s share, channel by channel' })
      await click(page.getByRole('group', { name: 'Show profit for' }).getByRole('button', { name: 'Sales channels' }), 1200)
      const amazon = page.locator('main tbody tr', { hasText: 'Amazon' }).first()
      await showAt(amazon, 260, 600)
      await pointAt(amazon.locator('td').nth(2))
      await pause(2000)
      await pointAt(page.locator('main tbody tr', { hasText: 'POS' }).first().locator('td').nth(2))
      await pause(2000)
    }],

    // ── The menu ─────────────────────────────────────────────────────────
    ['The menu', async () => {
      await said(300)
      await hideCaption()
      await toTop()
      await click(button('Expand sidebar'), 900)
      await say('Merchant', L.menu, { caption: 'The menu, in the product order' })
      const nav = page.getByRole('group', { name: 'Main navigation' })
      for (const name of ['Commerce', 'Retail', 'Marketing', 'Service', 'Merchandise', 'Maropay', 'Da Vinci AI']) {
        await pointAt(nav.getByRole('button', { name, exact: true }))
        await pause(450)
      }
      await pause(800)
    }],

    ['B2B under Commerce', async () => {
      await said(200)
      const commerce = page.getByRole('group', { name: 'Main navigation' }).getByRole('button', { name: 'Commerce', exact: true })
      await say('Merchant', L.menuB2B, { caption: 'B2B has its own place under Commerce' })
      await click(commerce, 700)
      // Straight across into the menu that opened: a pointer passing over another product opens that one instead.
      const from = await commerce.boundingBox()
      await page.mouse.move(from.x + from.width + 70, from.y + from.height / 2, { steps: FAST ? 2 : 15 })
      const flyout = page.locator('.sidebar-expanded-flyout')
      await pointAt(flyout.locator('.rail-flyout-subhead', { hasText: 'B2B' }))
      await pause(1200)
      await moveTo(flyout.locator('.rail-flyout-item', { hasText: 'Wholesale Applications' }))
      await pause(1600)
      await moveTo(flyout.locator('.rail-flyout-item', { hasText: 'Price Lists' }))
      await pause(1200)
      for (const name of ['Orders', 'Subscriptions', 'Promotions']) {
        await pointAt(flyout.locator('.rail-flyout-subhead', { hasText: name }))
        await pause(700)
      }
      await said(200)
      await hideCaption()
      await click(flyout.locator('.rail-flyout-item', { hasText: 'Wholesale Applications' }), 1400)
      await page.getByRole('heading', { name: /Wholesale Applications/ }).first().waitFor()
      await rest()
      await pause(1600)
      // Back to the narrow menu, as the rest of the film shows it.
      await click(button('Collapse sidebar'), 600)
    }],

    // ── Live View ────────────────────────────────────────────────────────
    ['Live View', async () => {
      await visit(`/accounts/${ACCOUNT}/analytics/live_view`)
      await page.locator('.leaflet-container').waitFor()
      await say('Merchant', L.live, { caption: 'Live View’s map draws again' })
      await showAt(page.getByRole('heading', { name: 'Sessions by location' }), 120, 800)
      await moveTo(page.locator('.leaflet-container'))
      await pause(1200)
      await click(button('Zoom in'), 1400)
      await click(button('Zoom out'), 1600)
      await rest()
    }],

    // ── Da Vinci takes you there ─────────────────────────────────────────
    ['Da Vinci takes you there', async () => {
      await visit(DAVINCI)
      const composer = page.getByPlaceholder('Message Da Vinci…')
      await composer.waitFor()
      await say('Visitor', L.way, { caption: 'Ask Da Vinci the way, in your own words' })
      await pause(1200)
      await ask(composer, 'take me to orders')
      const open = seen('.dv-place-card').getByRole('button', { name: 'Open Sales Orders' })
      await open.waitFor()
      await said(200)
      await say('Visitor', L.wayCard, { caption: 'Where the page is, and a button: nothing moves until you press it' })
      await pointAt(seen('.dv-place-card').getByText('Commerce › Orders › Sales Orders').first())
      await pause(2200)
      await moveTo(open)
      await said(200)
      await hideCaption()
      await click(open, 0)
      await page.getByRole('heading', { name: 'Sales Orders' }).first().waitFor()
      await pause(1200)
      await say('Visitor', L.wayDocked, { caption: 'The page opens, with Da Vinci beside it' })
      await pointAt(page.getByText(/^This is Sales Orders/).filter({ visible: true }).first())
      await pause(2400)
    }],

    ['Ask again from there', async () => {
      const docked = page.getByPlaceholder('Ask Da Vinci…')
      await said(200)
      await say('Visitor', L.wayProfit, { caption: '“Where do I see profit by channel?”' })
      await ask(docked, 'where do I see profit by channel?')
      const open = seen('.dv-place-card').getByRole('button', { name: 'Open Profit' }).last()
      await open.waitFor()
      await pause(800)
      await moveTo(seen('.dv-place-card').getByRole('button', { name: 'Take the Profit tour' }).last())
      await pause(1400)
      await moveTo(open)
      await said(200)
      await hideCaption()
      await click(open, 0)
      await page.getByRole('heading', { name: 'Profit', exact: true }).first().waitFor()
      await rest(WIDTH / 2, HEIGHT / 2)
      await pause(1800)
    }],

    ['Two places', async () => {
      const docked = page.getByPlaceholder('Ask Da Vinci…')
      await say('Visitor', L.wayTwo, { caption: 'Two pages fit: it offers both' })
      await ask(docked, 'take me to subscriptions')
      const last = seen('.dv-place-card').last()
      await last.getByRole('button', { name: 'Open Subscription plans' }).waitFor()
      await pointAt(last.getByText('Subscribers', { exact: true }).first())
      await pause(1400)
      await pointAt(last.getByText('Subscription plans', { exact: true }).first())
      await pause(2000)
    }],

    // ── Guided tours ─────────────────────────────────────────────────────
    ['Show me around', async () => {
      await visit(DAVINCI)
      // The conversation so far is on the page too: a new chat starts it clean.
      await click(page.getByRole('button', { name: /new chat/i }).first(), 600)
      await closeMessages()
      const composer = page.getByPlaceholder('Message Da Vinci…')
      await say('Visitor', L.tours, { caption: 'Four guided tours, from Da Vinci' })
      await ask(composer, 'Show me around')
      const list = seen('.dv-tour-list')
      await list.getByRole('button', { name: 'Start the Marketplaces tour' }).waitFor()
      for (const name of ['B2B tour', 'Profit tour', 'Marketplaces tour', 'Subscriptions tour']) {
        await pointAt(list.getByText(new RegExp(`^${name}`)).first())
        await pause(700)
      }
      await pause(800)
    }],

    ['Marketplaces tour', async () => {
      await said(200)
      await hideCaption()
      const start = seen('.dv-tour-list').getByRole('button', { name: 'Start the Marketplaces tour' })
      await click(start, 300)
      await page.locator('.demo-tour__card').waitFor()
      await page.getByText('Sync issue', { exact: true }).first().waitFor()
      await closeDocked()
      await pause(900)
      await say('Merchant', L.mpStart, { caption: 'The Marketplaces tour: a card leads the way' })
      await atCard()
      await pause(2600)
    }],

    ['eBay’s sync issue', async () => {
      await nextStep(page.getByRole('heading', { name: 'eBay', exact: true }))
      await say('Merchant', L.mpIssue, { caption: 'eBay rejected three listings: a sync issue' })
      await pointAt(page.locator('main').getByText('Sync issue', { exact: true }).first())
      await pause(2600)
    }],

    ['Retry', async () => {
      await nextStep(button('Retry 3 failed'))
      await say('Merchant', L.mpRetry, { caption: 'What to fix, and Retry sends them again' })
      await atCard()
      await pause(1600)
      await click(button('Retry 3 failed'), 400)
      await rest()
      await pause(2600)
    }],

    ['Amazon’s orders', async () => {
      await nextStep(page.getByRole('heading', { name: 'Amazon', exact: true }))
      await say('Merchant', L.mpOrders, { caption: 'Its orders are Maropost orders' })
      await rest()
      await pause(1400)
      await moveTo(page.getByRole('tab', { name: /^Fulfilment/ }))
      await pause(1000)
      await moveTo(page.getByRole('tab', { name: /^Returns/ }))
      await pause(1400)
    }],

    ['Connect another', async () => {
      await nextStep(page.getByRole('heading', { name: 'Create sales channel' }))
      await say('Merchant', L.mpConnect, { caption: 'Connect another marketplace' })
      await moveTo(page.getByRole('button', { name: /^Walmart US/ }))
      await pause(1200)
      await moveTo(page.getByRole('button', { name: /^TikTok Shop US/ }))
      await pause(1600)
      await said(200)
      await hideCaption()
      await click(tourButton('Finish'), 1400)
    }],

    ['Da Vinci offers a tour', async () => {
      await click(tourButton('Talk to Da Vinci'), 0)
      const composer = page.getByPlaceholder('Message Da Vinci…')
      await composer.waitFor()
      await click(page.getByRole('button', { name: /new chat/i }).first(), 600)
      await closeMessages()
      await say('Visitor', L.subAsk, { caption: '“How do subscriptions work?”' })
      await ask(composer, 'How do subscriptions work?')
      const start = seen('.dv-tour-list').getByRole('button', { name: 'Start the Subscriptions tour' }).last()
      await start.waitFor()
      await pause(900)
      await moveTo(start)
      await said(200)
      await hideCaption()
      await click(start, 300)
      await page.locator('.sf-plans').waitFor()
      await closeDocked()
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await pause(900)
    }],

    ['The starter kit', async () => {
      await say('Shopper', L.subKit, { caption: 'A starter kit sold on a plan' })
      await show(page.locator('.sf-plans'), 600)
      await pointAt(page.locator('.sf-plan__meta', { hasText: /^Renews as/ }).first())
      await pause(2600)
    }],

    ['Plans and failed renewals', async () => {
      await nextStep(page.getByRole('heading', { name: /plans/i }).first())
      await say('Merchant', L.subPlans, { caption: 'The plans, and the renewals that failed' })
      await rest()
      await pause(2400)
      await nextStep(page.getByRole('heading', { name: 'Subscribers' }).first())
      await pointAt(page.locator('main tbody tr').first().locator('td').nth(1))
      await pause(2400)
    }],

    ['A failed renewal', async () => {
      const onHold = page.getByText('The last renewal is on hold: out of stock', { exact: true })
      await nextStep(onHold)
      await say('Merchant', L.subFix, { caption: 'What went wrong, and what to do' })
      await pointAt(onHold)
      await pause(1600)
      await moveTo(page.locator('.mp-alert').getByRole('button', { name: 'Swap product', exact: true }))
      await pause(1800)
    }],

    ['The shopper’s account', async () => {
      await nextStep(page.locator('.sf-sub').first())
      await say('Shopper', L.subShopper, { caption: 'Shoppers manage their own subscription' })
      await pointAt(page.locator('.sf-sub__dates'))
      await pause(1400)
      for (const name of ['Pause', 'Change quantity', 'Change address']) {
        await moveTo(button(name))
        await pause(700)
      }
    }],

    ['What shoppers may change', async () => {
      await nextStep(page.getByRole('heading', { name: 'Subscription settings' }))
      await say('Merchant', L.subSettings, { caption: 'What shoppers may change, store by store' })
      await pointAt(page.getByText('Skip a delivery', { exact: true }).first())
      await pause(2400)
      await said(200)
      await hideCaption()
      await click(tourButton('Finish'), 1200)
      await click(page.locator('.demo-tour-host').getByRole('button', { name: 'End the tour' }), 400)
    }],

    ['The Profit tour', async () => {
      // A tour link, opened inside the app: Da Vinci offers the tour under its greeting.
      await visit(`${DAVINCI}?tour=profit`)
      const start = page.getByRole('button', { name: 'Start the Profit tour' }).filter({ visible: true }).first()
      await start.waitFor()
      await click(page.getByRole('button', { name: /new chat/i }).first(), 500)
      await page.locator('.mp-toast').first().waitFor().catch(() => {})
      await closeMessages()
      await rest(WIDTH / 2 + 360, HEIGHT / 2)
      await say('Visitor', L.profitTour, { caption: 'Each tour has its own link: ?tour=profit' })
      await pause(2000)
      await moveTo(start)
      await pause(2400)
    }],

    ['Close', async () => {
      await said(300)
      await card('Where to find it', 'User menu › What’s new. To send a tour, end the link with tour=b2b, tour=profit, tour=marketplaces or tour=subscriptions.', 'Maropost prototype')
      await say('Merchant', L.close, { caption: false })
      await said(1200)
    }],
  ]
}
