/**
 * What is new in the prototype, end to end, in one narrated film: the link's first screen,
 * the Profit report, marketplaces, subscriptions, and B2B ordering as the guided tour
 * (`?tour=b2b`) leads through it on the parts store. About seven minutes. The films
 * `subscriptions`, `trade`, `hallonvik` and `marketplace` stay the reference for each flow.
 * `npm run demo:film -- --film=whats-new` (after `npm run build`; the voice needs
 * GEMINI_API_KEY, `--silent` films it without).
 */
const FAST = process.argv.includes('--fast')

/** What the film says, in order. A line's number here is its number for `--revoice`. */
export const narration = {
  intro: 'Here is what is new in the Maropost prototype this week. Five changes, shown end to end, in about seven minutes.',
  link: 'First, the link. It now opens on a short welcome that asks who you are.',
  linkName: 'On a personal link, the name is already filled in. Change it, and Da Vinci uses the name you give.',
  greet: 'Choose Talk to Da Vinci, and it greets you by name, out loud.',
  // What Da Vinci itself says on the page (src/davinci/greeting.ts), heard in the film as it is on the link.
  daVinci: 'Hi Sarah — welcome to Maropost. I’m Da Vinci, how can I help you?',
  ask: 'Ask it a question, by voice or by typing, and it answers from the store’s own numbers.',
  profit: 'Second, a Profit report. It goes from revenue down to net income, with every cost on its own line.',
  profitLine: 'Each line says where its figure comes from. Cost of goods uses your cost prices, and estimates the products that have none.',
  profitCosts: 'Add what the business costs to run each month, and a tax rate, and the report reaches net income.',
  profitChannels: 'Split it by sales channel to see what each one really earns: the online store, the marketplaces, and the shops.',
  profitOne: 'Pick a channel, and its own statement opens underneath.',
  profitStores: 'Or by location, store by store.',
  profitPeriod: 'And compare this period with the one before.',
  marketplaces: 'Third, marketplaces. Amazon and eBay are sales channels now, with their listings, orders and sync activity in one place.',
  mpFix: 'When a marketplace rejects a listing, Maropost says what to fix. One click sends them again.',
  mpOrders: 'Tracking goes back to the marketplace, returns come in, and its orders are Maropost orders.',
  mpConnect: 'Connecting another marketplace takes a minute, through Marketplace Maximizer.',
  mpDone: 'Walmart is now a sales channel, syncing its first listings.',
  subShop: 'Fourth, subscriptions. A shopper subscribes on the store. Here, a starter kit that renews as refills.',
  subCart: 'The cart and the checkout say what each later delivery sends and costs, before the shopper agrees.',
  subscribers: 'The merchant sees every subscriber, and each renewal that was not charged, with the reason.',
  subFix: 'This one is on hold because a refill is out of stock. Swap the product, retry the renewal, and the subscription is active again.',
  shopper: 'On the store, shoppers manage their own subscription. They can skip a delivery, pause, or change the plan.',
  tour: 'And fifth, B2B ordering, with a guided tour you can send to a customer. Da Vinci offers it, and one click starts it.',
  store: 'The parts store sells to shoppers, and to repair shops and fleets at their own prices.',
  apply: 'A business applies for a business account on the store, with its tax number and delivery address.',
  applySend: 'It accepts the trade terms and sends the form. The store says the application is in review.',
  approve: 'The application lands in the admin. Approving it puts the business in a customer group, with its own price list.',
  prices: 'Back on the store, an approved account sees its trade price on every page, beside the usual one.',
  pricesList: 'In every list, in search, and in the cart.',
  quickOrder: 'Quick order is a whole order on one page. Type a part number to find it, then the quantities.',
  quickMin: 'Trade orders have a minimum. The page says how much is still missing, until the order passes it.',
  checkout: 'At checkout, the buyer adds a purchase order number, and can pay by bank transfer.',
  order: 'The order arrives in Commerce, tagged Wholesale, with the purchase order number on it.',
  priceList: 'The discount comes from a price list for the Wholesale group, which the merchant can change at any time.',
  close: 'All of this is listed under What’s new, in the user menu, and it is live on the main link today.',
}

export default function scenes({ page, ORIGIN, ACCOUNT, WIDTH, HEIGHT, pause, say, said, card, click, type, moveTo, go, closeMessages, startFilming }) {
  const L = narration
  const VITA = `/accounts/${ACCOUNT}/sales_channels/vitaheal-demo/storefront`
  const TORQ = `/accounts/${ACCOUNT}/sales_channels/torqline-demo/storefront`
  const CHANNELS = `/accounts/${ACCOUNT}/sales_channels`
  const SUBSCRIBERS = `/commerce/${ACCOUNT}/subscriptions/subscribers`
  const PO = 'PO-2026-204'
  // A new business with an email no seed uses, so it applies from scratch.
  const APPLICANT = {
    email: 'owen.hartley@example.com', firstName: 'Owen', lastName: 'Hartley', phone: '+1 303 555 0148',
    legalName: 'Hartley Motor Works LLC', tradingName: 'Hartley Motor Works', industry: 'Repair shop', taxId: '84-5550148',
    street: '1820 Blake Street', city: 'Denver', region: 'CO', zip: '80202',
  }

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
  const tab = (name) => page.getByRole('tab', { name: new RegExp(`^${name}`) })
  const field = (id) => page.locator(`#sf-ta-${id}`)
  /** Opens a Vuetify select in a form drawer by its label and picks an option by its exact name. */
  async function choose(label, option) {
    await click(page.locator('.mp-drawer-wrapper .v-select', { hasText: label }), 500)
    await click(page.getByRole('option', { name: option, exact: true }), 700)
  }
  /** The tour card's own buttons. */
  const tourButton = (name) => page.locator('.demo-tour-host').getByRole('button', { name, exact: true })
  /** The tour's next step, once the line being spoken has ended. */
  async function nextStep(arrived) {
    await said(300)
    await hideCaption()
    await closeMessages()
    await click(tourButton('Next'), 300)
    if (arrived) await arrived.waitFor()
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await pause(900)
  }

  return [
    // ── The link ─────────────────────────────────────────────────────────
    ['Title', async () => {
      // Da Vinci's voice has no service to ask while filming. The page is given quiet audio instead
      // (40 seconds of the stream it expects, longer than any scene stays), so it shows its words as it
      // does while it speaks, and never reaches the microphone a recording browser does not have;
      // the film's own sound carries them.
      await page.route('**/api/tts', (route) => route.fulfill({ status: 200, contentType: 'audio/L16;rate=24000', body: Buffer.alloc(24000 * 2 * 40) }))
      await page.goto(`${ORIGIN}/?name=Ross`)
      await page.waitForLoadState('networkidle')
      await page.getByPlaceholder('First name').waitFor()
      await card('What’s new', 'The link, Profit, marketplaces, subscriptions and B2B ordering, end to end', 'Maropost prototype · 9 December')
      await startFilming()
      await say('Merchant', L.intro, { caption: false })
      await pause(2500)
    }],

    ['The link', async () => {
      await say('Visitor', L.link, { caption: 'The link opens on a welcome that asks who you are' })
      await rest(WIDTH / 2 + 420, HEIGHT / 2)
      await pause(2600)
      await say('Visitor', L.linkName, { caption: 'A personal link fills the name in; change it and Da Vinci follows' })
      await pause(1800)
      await type(page.getByPlaceholder('First name'), 'Sarah', 900)
      await said(200)
      await say('Visitor', L.greet, { caption: 'Talk to Da Vinci, and it greets you by name' })
      await moveTo(page.locator('.dv-visitor-welcome__option--recommended'))
      await said(200)
      await click(page.locator('.dv-visitor-welcome__option--recommended'), 0)
      await say('Visitor', L.daVinci, { caption: 'Da Vinci greets every visitor by name' })
      await page.getByText('Hi Sarah — welcome to Maropost', { exact: false }).first().waitFor()
      await rest(WIDTH / 2 + 320, HEIGHT / 2 + 60)
      await said(300)
    }],

    ['Ask Da Vinci', async () => {
      await say('Visitor', L.ask, { caption: 'Ask a question: it answers from the store’s own numbers' })
      await click(page.getByRole('button', { name: /revenue this week/ }), 300)
      await page.getByText(/^Revenue is (up|down)/).first().waitFor()
      await rest()
      await pause(4200)
    }],

    // ── Profit ───────────────────────────────────────────────────────────
    ['Profit', async () => {
      // The report opens on its Overview; this film shows the statement. A first visit already has the
      // sample costs in, so they are cleared here for "Down to net income" to add them.
      await visit(`/accounts/${ACCOUNT}/analytics/profit?tab=statement`)
      await page.getByRole('heading', { name: 'Profit', exact: true }).first().waitFor()
      await page.getByRole('button', { name: 'Clear', exact: true }).click()
      await say('Merchant', L.profit, { caption: 'Profit: from revenue to net income' })
      await pause(1200)
      await show(page.locator('.profit-report__main'), 2800)
    }],

    ['Where a figure comes from', async () => {
      await say('Merchant', L.profitLine, { caption: 'Each line says where its figure comes from' })
      await click(button('Refine: Cost of goods'), 600)
      await page.locator('.mp-drawer-wrapper').getByText('how this figure is worked out', { exact: false }).waitFor()
      await rest(WIDTH / 2 - 200, HEIGHT / 2)
      await pause(4200)
      await said(200)
      await click(page.locator('.mp-drawer-wrapper').getByRole('button', { name: 'Close', exact: true }).last(), 600)
    }],

    ['Down to net income', async () => {
      await say('Merchant', L.profitCosts, { caption: 'Operating costs and a tax rate take it to net income' })
      const sample = button('Fill sample figures')
      await show(sample, 500)
      await click(sample, 1200)
      await closeMessages()
      await pointAt(page.locator('.profit-statement__rows').getByText('Net income', { exact: true }).first())
      await pause(3200)
    }],

    ['By channel and by store', async () => {
      await said(200)
      await toTop()
      const scope = page.getByRole('group', { name: 'Show profit for' })
      await say('Merchant', L.profitChannels, { caption: 'By sales channel: what each one really earns' })
      await click(scope.getByRole('button', { name: 'Sales channels' }), 1200)
      await pointAt(page.locator('main tbody tr').first().locator('td, th').first())
      await pause(3600)
      await say('Merchant', L.profitOne, { caption: 'Pick a channel for its own statement' })
      await click(page.locator('main tbody tr', { hasText: 'Amazon' }).first().locator('td, th').first(), 900)
      await show(page.locator('.profit-report__main'), 2400)
      await said(200)
      await toTop()
      await say('Merchant', L.profitStores, { caption: 'By location, store by store' })
      await click(scope.getByRole('button', { name: 'Locations' }), 1200)
      await pointAt(page.locator('main tbody tr').first().locator('td, th').first())
      await pause(1600)
      await say('Merchant', L.profitPeriod, { caption: 'This period against the one before' })
      await click(page.getByRole('group', { name: 'Period' }).getByRole('button', { name: 'Previous 30 days' }), 2400)
    }],

    // ── Marketplaces ─────────────────────────────────────────────────────
    ['Marketplaces', async () => {
      await visit(`${CHANNELS}?tab=marketplace`)
      await page.getByText('Sync issue', { exact: true }).first().waitFor()
      await say('Merchant', L.marketplaces, { caption: 'Amazon and eBay are sales channels' })
      await rest()
      await pause(2400)
      await moveTo(page.getByText('Sync issue', { exact: true }).first())
      await pause(2200)
    }],

    ['Fix a rejected listing', async () => {
      await said(200)
      await hideCaption()
      await click(page.getByRole('link', { name: 'eBay', exact: true }), 600)
      await page.getByRole('heading', { name: 'eBay', exact: true }).waitFor()
      await say('Merchant', L.mpFix, { caption: 'A rejected listing says what to fix; Retry sends it again' })
      await rest()
      await pause(1600)
      await click(button('Review listings'), 600)
      await rest(WIDTH - 80, HEIGHT - 260)
      await pause(3000)
      await click(button('Retry 3 failed'), 400)
      await rest()
      await pause(3600)
    }],

    ['Orders, tracking and returns', async () => {
      await visit(`${CHANNELS}/marketplace-amazon`, 600)
      await page.getByRole('heading', { name: 'Amazon', exact: true }).waitFor()
      await say('Merchant', L.mpOrders, { caption: 'Tracking out, returns in, and its orders are Maropost orders' })
      await rest()
      await pause(1600)
      await click(tab('Fulfilment'), 2200)
      await click(tab('Returns'), 2200)
      await click(tab('Orders'), 2000)
    }],

    ['Connect another marketplace', async () => {
      await visit(`${CHANNELS}?tab=marketplace`, 600)
      await say('Merchant', L.mpConnect, { caption: 'Connect Walmart through Marketplace Maximizer' })
      await click(button('Connect more marketplaces'), 600)
      await click(page.getByRole('button', { name: /^Walmart US/ }), 1200)
      await click(button('Continue to Cresco', false), 300)
      await button('Continue').waitFor()
      await rest()
      await pause(1400)
      await click(button('Continue'), 500)
      await click(button('Connect Walmart account'), 1800)
      await click(button('Continue'), 600)
      await rest()
      await pause(1200)
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' }))
      await pause(1600)
      await said(200)
      await hideCaption()
      await click(page.getByRole('button', { name: /^Send \d+ products/ }), 400)
      await button('Return to Maropost').waitFor()
      await pause(1400)
      await click(button('Return to Maropost'), 400)
      await page.getByRole('heading', { name: 'Walmart US', exact: true }).waitFor()
      await say('Merchant', L.mpDone, { caption: 'Walmart US is a sales channel' })
      await rest()
      await pause(3600)
    }],

    // ── Subscriptions ────────────────────────────────────────────────────
    ['A shopper subscribes', async () => {
      await visit(VITA)
      await say('Shopper', L.subShop, { caption: 'A shopper subscribes: a starter kit that renews as refills' })
      await rest(WIDTH / 2, HEIGHT / 2)
      await pause(1800)
      await go(`${VITA}/products/unwind-starter-kit-2017`, 1200)
      await page.locator('.sf-plans').waitFor()
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await pause(1400)
      await show(page.locator('.sf-plans'), 900)
      await pointAt(page.locator('.sf-plan__meta', { hasText: /^Renews as/ }))
      await pause(3000)
    }],

    ['The cart and the agreement', async () => {
      await said(200)
      await hideCaption()
      const add = page.locator('.sf-pm__add')
      await show(add, 300)
      await click(add, 600)
      const viewCart = page.locator('.sf-pm__view-cart')
      await viewCart.waitFor()
      await click(viewCart, 0)
      const recurring = page.locator('.sf-cart__recurring')
      await recurring.waitFor()
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await say('Shopper', L.subCart, { caption: 'The cart and checkout say what later deliveries cost' })
      await pointAt(recurring)
      await pause(2800)
      await click(page.getByRole('button', { name: 'Checkout', exact: true }), 0)
      const consent = page.locator('.sf-co__consent label span').first()
      await consent.waitFor()
      await show(consent, 600)
      await pointAt(consent)
      await pause(2600)
    }],

    ['Failed renewals', async () => {
      await visit(SUBSCRIBERS)
      await page.getByRole('heading', { name: 'Subscribers' }).waitFor()
      await say('Merchant', L.subscribers, { caption: 'Subscribers, and the renewals that failed' })
      await rest()
      await pause(1800)
      await click(tab('Failed renewals'), 900)
      await pointAt(page.locator('main tbody tr', { hasText: 'Noah Patel' }).getByText('Card declined'))
      await pause(2200)
    }],

    ['Fix one', async () => {
      await said(200)
      await hideCaption()
      await click(tab('On hold'), 600)
      await click(page.getByRole('link', { name: 'Maya Reyes' }), 0)
      const onHold = page.getByText('The last renewal is on hold: out of stock', { exact: true })
      await onHold.waitFor()
      await say('Merchant', L.subFix, { caption: 'Out of stock: swap the product, then retry the renewal' })
      await pointAt(onHold)
      await pause(1800)
      await click(page.locator('.mp-alert').getByRole('button', { name: 'Swap product', exact: true }), 600)
      await choose('Each renewal sends', 'Clear Focus')
      await choose('Variant', 'Refill')
      await page.locator('.mp-drawer-wrapper .mp-alert', { hasText: 'Each renewal sends' }).waitFor()
      await pause(1200)
      await click(page.locator('.mp-drawer-wrapper').getByRole('button', { name: 'Swap product', exact: true }), 900)
      await closeMessages()
      await click(button('Retry renewal').first(), 500)
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('button', { name: 'Retry renewal' }).waitFor()
      await pause(1000)
      await click(dialog.getByRole('button', { name: 'Retry renewal' }), 0)
      await page.locator('.mp-toast').getByRole('button', { name: 'View order' }).waitFor()
      await pointAt(page.locator('main .v-chip', { hasText: /^\s*Active\s*$/ }).first())
      await pause(2400)
    }],

    ['The shopper’s account', async () => {
      await said(300)
      // Signed in as a subscriber, as the code sign-in would leave the tab.
      await page.evaluate(() => {
        document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('storefrontShopper').signIn('vitaheal-demo', 'henry.walsh@example.com')
      })
      await visit(`${VITA}/account`)
      await page.locator('.sf-sub').first().waitFor()
      await say('Shopper', L.shopper, { caption: 'Shoppers manage their own subscription' })
      await showAt(page.locator('.sf-sub').first(), 110, 800)
      await pointAt(page.locator('.sf-sub__dates'))
      await pause(1800)
      for (const name of ['Pause', 'Change quantity']) {
        await moveTo(button(name))
        await pause(900)
      }
      await pause(800)
    }],

    // ── B2B ordering ─────────────────────────────────────────────────────
    ['The B2B tour', async () => {
      // A tour link, opened inside the app: Da Vinci offers the tour under its greeting.
      await visit(`/accounts/${ACCOUNT}/da-vinci/experience?tour=b2b`)
      const start = page.getByRole('button', { name: 'Start the B2B tour' })
      await start.waitFor()
      // The earlier answer is still on the page: a new chat leaves the greeting and the offer.
      await click(page.getByRole('button', { name: /new chat/i }).first(), 500)
      await closeMessages()
      await rest(WIDTH / 2 + 360, HEIGHT / 2)
      await say('Visitor', L.tour, { caption: 'A link with ?tour=b2b offers a guided B2B tour' })
      await pause(2600)
      await moveTo(start)
      await said(200)
      await hideCaption()
      await click(start, 300)
      await page.locator('.demo-tour__card').waitFor()
      await pause(900)
      await say('Shopper', L.store, { caption: 'One store for shoppers and the trade' })
      await pointAt(page.locator('.demo-tour__title'))
      await pause(3200)
    }],

    ['A business applies', async () => {
      await nextStep(page.getByRole('heading', { name: 'Apply for a business account' }))
      await say('Buyer', L.apply, { caption: 'A repair shop applies for a business account' })
      await type(field('email'), APPLICANT.email, 200)
      await type(field('firstName'), APPLICANT.firstName, 150)
      await type(field('lastName'), APPLICANT.lastName, 150)
      await type(field('phone'), APPLICANT.phone, 300)
      await show(field('legalName'), 300)
      await type(field('legalName'), APPLICANT.legalName, 150)
      await field('businessType').selectOption({ index: 1 })
      await type(field('taxId'), APPLICANT.taxId, 400)
      await show(field('address-line1'), 300)
      await type(field('address-line1'), APPLICANT.street, 150)
      await type(field('address-city'), APPLICANT.city, 150)
      await type(field('address-region'), APPLICANT.region, 150)
      await type(field('address-postalCode'), APPLICANT.zip, 400)
    }],

    ['The terms, and sent', async () => {
      await said(200)
      await say('Buyer', L.applySend, { caption: 'Trade terms accepted, and the application is in review' })
      const terms = field('terms')
      await show(terms, 400)
      await click(terms, 700)
      await hideCaption()
      await click(button('Send application'), 400)
      await page.getByLabel('Verification code', { exact: true }).fill('123456')
      await click(page.getByRole('button', { name: 'Verify and submit' }), 300)
      await page.getByRole('heading', { name: /Application sent/i }).waitFor()
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await pause(2600)
    }],

    ['The team approves', async () => {
      await nextStep(page.getByRole('heading', { name: /Hartley Motor Works/ }).first())
      await say('Merchant', L.approve, { caption: 'Approving puts the business in a customer group' })
      await pause(2400)
      await click(button('Approve'), 500)
      const dialog = page.getByRole('dialog', { name: 'Approve this application?' })
      await dialog.getByText('25% off', { exact: false }).waitFor()
      await pointAt(dialog.getByText('25% off', { exact: false }))
      await pause(2600)
      await said(200)
      await click(dialog.getByRole('button', { name: 'Approve', exact: true }), 300)
      await page.locator('main').getByText('Approved', { exact: true }).first().waitFor()
      await pause(1400)
    }],

    ['Trade prices', async () => {
      const usual = page.locator('s', { hasText: '$64.99' }).first()
      await nextStep(usual)
      await say('Buyer', L.prices, { caption: 'Trade prices on every page' })
      await pointAt(usual)
      await pause(3400)
      await said(200)
      await hideCaption()
      await go(`${TORQ}/collections/brakes`, 1200)
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await say('Buyer', L.pricesList, { caption: 'In every list, in search and in the cart' })
      await page.evaluate(() => window.scrollTo({ top: 320, behavior: 'smooth' }))
      await settle()
      await pointAt(page.locator('main s').first())
      await pause(2400)
    }],

    ['Quick order', async () => {
      await said(200)
      await hideCaption()
      // Back to the tour's own step: Next from "Trade prices" opens Quick order.
      await click(tourButton('Next'), 300)
      await page.getByRole('heading', { name: 'Quick order' }).waitFor()
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await pause(900)
      await say('Buyer', L.quickOrder, { caption: 'Quick order: a whole order by part number' })
      await pause(1400)
      await type(page.locator('#sf-qo-find'), 'tq brk', 900)
      await pointAt(page.locator('.sf-qo__found'))
      await pause(1400)
      const quantities = page.locator('.sf-qo__qty')
      await said(200)
      await say('Buyer', L.quickMin, { caption: 'The minimum order, and how much is still missing' })
      await type(quantities.nth(0), '1', 500)
      const missing = page.locator('.sf-qo__min')
      await missing.waitFor()
      await show(missing, 300)
      await pointAt(missing)
      await pause(2600)
      await show(quantities.nth(0), 300)
      await type(quantities.nth(0), '6', 300)
      await type(quantities.nth(1), '6', 600)
      await missing.waitFor({ state: 'detached' })
      await show(page.locator('.sf-qo__total'), 1600)
      await said(200)
      await hideCaption()
      await click(page.getByRole('button', { name: 'Add to cart' }), 300)
      await page.getByRole('button', { name: 'Checkout', exact: true }).waitFor()
      await pause(1400)
    }],

    ['Checkout', async () => {
      await nextStep(page.locator('#sf-co-po'))
      await say('Buyer', L.checkout, { caption: 'A PO number, and payment by bank transfer' })
      await showAt(page.getByRole('heading', { name: 'Contact' }), 40, 800)
      await type(page.locator('#sf-co-po'), PO, 1000)
      const bank = page.locator('.sf-co__option-head', { hasText: 'Bank transfer' })
      await show(bank, 600)
      await click(bank, 1400)
      await said(200)
      await hideCaption()
      const place = page.getByRole('button', { name: 'Place order' })
      await show(place, 400)
      await click(place, 300)
      await page.locator('#sf-co-done').waitFor()
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await pause(2200)
    }],

    ['The order in Commerce', async () => {
      await nextStep(page.locator('main').getByText(PO, { exact: true }).first())
      await say('Merchant', L.order, { caption: 'The order, tagged Wholesale, with its PO number' })
      await pointAt(page.locator('main').getByText(PO, { exact: true }).first())
      await pause(2400)
      await pointAt(page.locator('main').getByText('Wholesale', { exact: true }).first())
      await pause(2200)
      await said(200)
      await hideCaption()
      await click(tourButton('Finish'), 1800)
      await click(page.locator('.demo-tour-host').getByRole('button', { name: 'End the tour' }), 400)
    }],

    ['The price list', async () => {
      await visit(`/commerce/${ACCOUNT}/price-lists`)
      const list = page.locator('main tbody tr', { hasText: 'Torqline' }).first()
      await list.waitFor()
      await say('Merchant', L.priceList, { caption: 'The trade discount is a price list the merchant controls' })
      await pointAt(list.locator('td, th').nth(1))
      await pause(3600)
    }],

    ['Close', async () => {
      await said(300)
      await card('Where to find it', 'User menu › What’s new · future.maropost.com/?tour=b2b', 'Maropost prototype')
      await say('Merchant', L.close, { caption: false })
      await said(1200)
    }],
  ]
}
