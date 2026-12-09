/**
 * What is new in the prototype, in one narrated film: the link's first screen, the Profit
 * report, marketplaces, subscriptions, and B2B ordering as the guided tour (`?tour=b2b`)
 * shows it on the parts store. Each part is a look, not the whole feature: the films
 * `subscriptions`, `trade` and `hallonvik` go deeper.
 * `npm run demo:film -- --film=whats-new` (after `npm run build`; the voice needs
 * GEMINI_API_KEY, `--silent` films it without).
 */
const FAST = process.argv.includes('--fast')

/** What the film says, in order. A line's number here is its number for `--revoice`. */
export const narration = {
  intro: 'Here is what is new in the Maropost prototype this week. Five changes, in about four minutes.',
  link: 'First, the link. It now opens on a short welcome that asks who you are.',
  greet: 'You give your name, choose Talk to Da Vinci, and Da Vinci greets you by name, out loud.',
  // What Da Vinci itself says on the page (src/davinci/greeting.ts), heard in the film as it is on the link.
  daVinci: 'Hi Sarah — welcome to Maropost. I’m Da Vinci, how can I help you?',
  profit: 'Second, a Profit report. It goes from revenue down to net income, with every cost on its own line.',
  profitChannels: 'Split it by sales channel to see what each one really earns: the online store, the marketplaces, and the shops.',
  profitStores: 'Or by location, store by store.',
  marketplaces: 'Third, marketplaces. Amazon and eBay are sales channels now, with their listings, orders and sync activity in one place.',
  subscribers: 'Fourth, subscriptions. The merchant sees every subscriber, and each renewal that failed, with the reason.',
  shopper: 'On the store, shoppers manage their own subscription. They can skip a delivery, pause, or change the plan.',
  tour: 'And fifth, B2B ordering, with a guided tour you can send to a customer. Da Vinci offers it, and one click starts it.',
  store: 'The parts store sells to shoppers, and to repair shops and fleets at their own prices.',
  apply: 'A business applies for a trade account on the store, with its tax number and delivery address.',
  approve: 'The application lands in the admin. Approving it puts the business in a customer group, with its own price list.',
  prices: 'Back on the store, an approved account sees its trade price on every page, beside the usual one.',
  quickOrder: 'Quick order is a whole order on one page. Type a part number to find it, then the quantities.',
  checkout: 'At checkout, the buyer adds a purchase order number, and can pay by bank transfer.',
  order: 'The order arrives in Commerce, tagged Wholesale, with the purchase order number on it.',
  close: 'All of this is listed under What’s new, in the user menu, and it is live on the main link today.',
}

export default function scenes({ page, ORIGIN, ACCOUNT, WIDTH, HEIGHT, pause, say, said, caption, card, click, type, moveTo, go, startFilming }) {
  const L = narration
  const SHOP = `/accounts/${ACCOUNT}/sales_channels/vitaheal-demo/storefront`
  const PO = 'PO-2026-204'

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
    await go(path, settleMs)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  }
  const button = (name) => page.getByRole('button', { name, exact: true })
  const tab = (name) => page.getByRole('tab', { name: new RegExp(`^${name}`) })
  /** The tour card's own buttons. */
  const tourButton = (name) => page.locator('.demo-tour-host').getByRole('button', { name, exact: true })
  /** The tour's next step, once the line being spoken has ended. */
  async function nextStep(heading) {
    await said(300)
    await hideCaption()
    await click(tourButton('Next'), 300)
    if (heading) await heading.waitFor()
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await pause(900)
  }

  return [
    ['Title', async () => {
      // Da Vinci's voice has no service to ask while filming. The page is given quiet audio instead
      // (12 seconds of the stream it expects), so it shows its greeting as it does while it speaks;
      // the film's own sound carries the words.
      await page.route('**/api/tts', (route) => route.fulfill({ status: 200, contentType: 'audio/L16;rate=24000', body: Buffer.alloc(24000 * 2 * 12) }))
      await page.goto(`${ORIGIN}/`)
      await page.waitForLoadState('networkidle')
      await page.getByPlaceholder('First name').waitFor()
      await card('What’s new', 'The link, Profit, marketplaces, subscriptions and B2B ordering', 'Maropost prototype · 9 December')
      await startFilming()
      await say('Merchant', L.intro, { caption: false })
      await pause(2500)
    }],

    ['The link', async () => {
      await say('Visitor', L.link, { caption: 'The link opens on a welcome that asks who you are' })
      await page.mouse.move(WIDTH / 2, HEIGHT / 2 + 120, { steps: FAST ? 2 : 25 })
      await pause(2200)
      await say('Visitor', L.greet, { caption: 'Give a name, then choose Talk to Da Vinci' })
      await type(page.getByPlaceholder('First name'), 'Sarah', 600)
      await moveTo(page.locator('.dv-visitor-welcome__option--recommended'))
      await said(200)
      await click(page.locator('.dv-visitor-welcome__option--recommended'), 0)
      await say('Visitor', L.daVinci, { caption: 'Da Vinci greets every visitor by name' })
      await page.getByText('Hi Sarah — welcome to Maropost', { exact: false }).first().waitFor()
      await page.mouse.move(WIDTH / 2 + 300, HEIGHT / 2 + 60, { steps: FAST ? 2 : 25 })
      await said(500)
    }],

    ['Profit', async () => {
      await visit(`/accounts/${ACCOUNT}/analytics/profit`)
      await page.getByRole('heading', { name: 'Profit', exact: true }).first().waitFor()
      await say('Merchant', L.profit, { caption: 'Profit: from revenue to net income' })
      await pause(1200)
      await show(page.locator('.profit-report__main'), 2600)
      await said(200)
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
      await settle()
      await say('Merchant', L.profitChannels, { caption: 'By sales channel: what each one really earns' })
      await click(page.getByRole('group', { name: 'Show profit for' }).getByRole('button', { name: 'Sales channels' }), 1200)
      await pointAt(page.locator('main tbody tr').first().locator('td, th').first())
      await pause(3200)
      await say('Merchant', L.profitStores, { caption: 'By location, store by store' })
      await click(page.getByRole('group', { name: 'Show profit for' }).getByRole('button', { name: 'Locations' }), 1200)
      await pointAt(page.locator('main tbody tr').first().locator('td, th').first())
      await pause(1800)
    }],

    ['Marketplaces', async () => {
      await visit(`/accounts/${ACCOUNT}/sales_channels`)
      await page.getByRole('heading', { name: 'Sales Channels' }).first().waitFor()
      await say('Merchant', L.marketplaces, { caption: 'Amazon and eBay are sales channels' })
      await pointAt(page.locator('main').getByText('Amazon', { exact: true }).first())
      await pause(1800)
      await go(`/accounts/${ACCOUNT}/sales_channels/marketplace-amazon`, 1400)
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await pause(1800)
      await page.evaluate(() => window.scrollTo({ top: 420, behavior: 'smooth' }))
      await settle()
      await pause(2200)
    }],

    ['Subscriptions', async () => {
      await visit(`/commerce/${ACCOUNT}/subscriptions/subscribers`)
      await page.getByRole('heading', { name: 'Subscribers' }).waitFor()
      await say('Merchant', L.subscribers, { caption: 'Subscribers, and the renewals that failed' })
      await pause(1600)
      await click(tab('Failed renewals'), 900)
      await pointAt(page.locator('main tbody tr', { hasText: 'Noah Patel' }).getByText('Card declined'))
      await pause(2400)
      // The shopper's side: signed in as a subscriber, as the code sign-in would leave the tab.
      await said(300)
      await page.evaluate(() => {
        const store = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('storefrontShopper')
        if (store) store.signIn('vitaheal-demo', 'henry.walsh@example.com')
        // No store page has been open yet: the store reads who is signed in when the first one opens.
        else sessionStorage.setItem('mp.storefront.shopper.v1', JSON.stringify({ 'vitaheal-demo': 'henry.walsh@example.com' }))
      })
      await visit(`${SHOP}/account`)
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

    ['The B2B tour', async () => {
      // A tour link, opened inside the app: Da Vinci offers the tour under its greeting.
      await visit(`/accounts/${ACCOUNT}/da-vinci/experience?tour=b2b`)
      const start = page.getByRole('button', { name: 'Start the B2B tour' })
      await start.waitFor()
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
      await nextStep(page.getByRole('heading', { name: 'Apply for a trade account' }))
      await say('Buyer', L.apply, { caption: 'A business applies for a trade account' })
      await show(page.locator('#sf-ta-legalName'), 1400)
      await show(page.locator('#sf-ta-address-line1'), 1600)
    }],

    ['The team approves', async () => {
      await nextStep(page.getByRole('heading', { name: 'Vargas Auto Repair' }).first())
      await say('Merchant', L.approve, { caption: 'Approving puts the business in a customer group' })
      await pause(2400)
      await click(button('Approve'), 500)
      const dialog = page.locator('.mp-dialog__card', { hasText: 'Approve this application?' })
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
      await pause(3600)
    }],

    ['Quick order', async () => {
      await nextStep(page.getByRole('heading', { name: 'Quick order' }))
      await say('Buyer', L.quickOrder, { caption: 'Quick order: a whole order by part number' })
      await pause(1400)
      await type(page.locator('#sf-qo-find'), 'tq brk', 900)
      await pointAt(page.locator('.sf-qo__found'))
      await pause(1200)
      const quantities = page.locator('.sf-qo__qty')
      await type(quantities.nth(0), '6', 300)
      await type(quantities.nth(1), '6', 600)
      await show(page.locator('.sf-qo__total'), 1600)
      await said(200)
      await hideCaption()
      await click(page.getByRole('button', { name: 'Add to cart' }), 300)
      await page.getByRole('button', { name: 'Checkout', exact: true }).waitFor()
      await pause(1200)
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
      await pause(2400)
      await said(200)
      await hideCaption()
      await click(tourButton('Finish'), 2600)
    }],

    ['Close', async () => {
      await card('Where to find it', 'User menu › What’s new · future.maropost.com/?tour=b2b', 'Maropost prototype')
      await say('Merchant', L.close, { caption: false })
      await said(1200)
    }],
  ]
}
