/**
 * Merchandising from a free trial to a paid package, in one narrated film: signing up, the sample
 * products, a pin and what the shopper sees, a limit, a locked report, used-up sessions, the end of the
 * trial, the four packages, paying for one store, billing, and the same account in the current app.
 * About four minutes. The guided tour (`?tour=merchandising`) goes the same way.
 * `npm run demo:film -- --film=plg-merchandising` (after `npm run build`; the voice needs
 * GEMINI_API_KEY, `--silent` films it without).
 */
const FAST = process.argv.includes('--fast')

/** What the film says, in order. A line's number here is its number for `--revoice`. */
export const narration = {
  intro: 'This is how a merchant meets Merchandising in the Maropost prototype: from a free trial, through its limits, to a paid package.',
  signup: 'Signing up takes a work email, a country, and a company name. No credit card.',
  email: 'The email’s button leads to a password, and the account opens.',
  started: 'The trial opens with one empty store, already connected to Merchandising, and a short list of steps.',
  sample: 'One click on Use sample products fills the store. It adds twenty products, and a theme to go with them.',
  preview: 'Search works straight away. Type a word to see what shoppers will find, and why each product ranks where it does.',
  pin: 'A pin decides what a search shows first. This one is for the word jacket.',
  shopper: 'And on the store itself, the pinned jacket now comes first.',
  limit: 'A trial has limits. Here it is ten synonyms: the page counts them, and at ten it says so.',
  locked: 'Reports come with a package. A locked page names the first package that has it, and leads straight there.',
  sessions: 'A trial has fifty thousand sessions. When they run out, shoppers still search and buy. The merchant’s own rules pause until a package is chosen.',
  ended: 'When the trial ends, one page says what is kept and until when, what has stopped, and the plan that brings it back.',
  packages: 'There are four packages. The lowest one that keeps what this store has set up is marked, with the reason. A cheaper one says what would stay paused.',
  commerce: 'Every Commerce plan includes Merchandising Basic, on every store.',
  checkout: 'A package is bought for one store. Here, Essential, together with a Commerce plan.',
  twoStep: 'After paying, the account sets up two-step sign-in.',
  open: 'Then the merchant is back on the page that was locked. It is open now.',
  billing: 'Account and Billing lists every store, with its package, its sessions, and its price.',
  current: 'The same account opens in the current app too, with crowns on what a bigger package would add.',
  close: 'One link opens a guided tour of all of this.',
}

export default function scenes({ page, ORIGIN, WIDTH, HEIGHT, pause, say, said, card, click, type, go, closeMessages, startFilming }) {
  const L = narration
  let account = ''
  const STORE = 'birch-supply'
  const merch = (path = '') => `/accounts/${account}/sales_channels/${STORE}/merchandising${path}`

  /** Runs `fn(at, arg)` in the page: `at('createSynonym')` is the app's store that has that action. */
  const inApp = (fn, arg) => page.evaluate(([source, value]) => {
    const stores = [...document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.values()]
    return new Function('at', 'arg', `return (${source})(at, arg)`)((key) => stores.find((store) => key in store), value)
  }, [fn.toString(), arg])
  const button = (name, exact = true) => page.getByRole('button', { name, exact })
  const rest = (x = WIDTH - 60, y = HEIGHT / 2) => page.mouse.move(x, y, { steps: FAST ? 2 : 20 })
  /** Fades the caption out and waits for the fade, so it never sits over the next page. */
  async function hideCaption() {
    await page.evaluate(() => {
      document.getElementById('dv-caption')?.classList.remove('is-on')
      document.documentElement.classList.remove('dv-captioned')
    })
    await page.waitForTimeout(FAST ? 60 : 400)
  }
  /** To another page, once the line being spoken has ended, opening at its top. */
  async function visit(path, settle = 1400) {
    await said(300)
    await hideCaption()
    await closeMessages()
    await go(path, settle)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  }
  /** Scrolls until the element is in the middle of the screen. */
  async function show(target, after = 900) {
    await target.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    await pause(600 + after)
  }

  /** Scrolls until the element is just under the app's bar, so a row of cards shows from its top. */
  async function showTop(target, after = 900) {
    await target.evaluate((el) => {
      const pane = (function up(node) { return !node || node === document.body ? null : node.scrollHeight > node.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(node).overflowY) ? node : up(node.parentElement) })(el.parentElement)
      const by = el.getBoundingClientRect().top - 110
      ;(pane ?? window).scrollBy({ top: by, behavior: 'smooth' })
    })
    await pause(600 + after)
  }

  return [
    ['Title', async () => {
      await page.goto(`${ORIGIN}/signup`)
      await page.waitForLoadState('networkidle')
      await page.getByLabel(/work email/i).waitFor()
      await card('Merchandising, from trial to paid', 'A free trial with search and merchandising, its limits, and a package bought for one store', 'Maropost prototype · December 2026')
      await startFilming()
      await say('Merchant', L.intro, { caption: false })
      await pause(1200)
    }],

    ['Sign up', async () => {
      await say('Merchant', L.signup, { caption: 'An email, a country and a company. No credit card' })
      await type(page.getByLabel(/work email/i), 'sam@birchsupply.example', 300)
      await click(page.getByLabel(/country/i).first(), 200)
      await page.keyboard.type('United States', { delay: FAST ? 0 : 60 })
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await pause(300)
      await type(page.getByLabel(/company/i).first(), 'Birch Supply', 500)
      await click(page.getByRole('button', { name: /start|free trial|create/i }).last(), 300)
      const verify = page.getByRole('link', { name: 'Verify email' })
      await verify.waitFor()
      await say('Merchant', L.email, { caption: 'The email leads to a password, and the account opens' })
      await pause(1200)
      await click(verify, 500)
      await type(page.getByLabel(/^password/i), 'birch-supply-2026', 400)
      await said(200)
      await hideCaption()
      await click(button('Open my account'), 200)
      await page.waitForURL(/get-started/)
      account = page.url().match(/accounts\/(\d+)/)[1]
      await pause(900)
    }],

    ['Get started', async () => {
      await say('Merchant', L.started, { caption: 'One empty store, connected to Merchandising' })
      await rest()
      await pause(3000)
      const first = page.getByText('Add your first product').first()
      await show(first, 200)
      await click(first, 700)
      await say('Merchant', L.sample, { caption: '20 sample products and a theme, in one click' })
      await click(button('Use sample products'), 2200)
    }],

    ['Search preview', async () => {
      await visit(merch('/search/preview'))
      await say('Merchant', L.preview, { caption: 'What shoppers find, and why it ranks there' })
      const field = page.locator('main input[type="text"], main input[type="search"], main .v-text-field input').first()
      await type(field, 'jacket', 1600)
      await rest()
      await pause(2600)
    }],

    ['A pin', async () => {
      await inApp((at) => {
        const jacket = at('nextProductId').products.filter((product) => /jacket/i.test(product.name) && product.channelIds?.includes('birch-supply')).pop()
        at('createSearchPin').createSearchPin({ query: 'jacket', pinnedProductIds: [String(jacket.id)] })
      })
      await visit(merch('/search/default-merchandising'))
      await say('Merchant', L.pin, { caption: 'A pin puts a product first for a search' })
      await rest()
      await pause(2600)
      await visit(`/accounts/${account}/sales_channels/${STORE}/storefront/search?q=jacket`, 1800)
      await say('Shopper', L.shopper, { caption: 'On the store, the pinned jacket comes first' })
      await page.mouse.move(520, 600, { steps: FAST ? 2 : 30 })
      await pause(2600)
    }],

    ['Limits', async () => {
      await inApp((at) => {
        const pairs = [['jacket', 'parka'], ['sweater', 'jumper'], ['trousers', 'pants'], ['tee', 't-shirt'], ['beanie', 'winter hat'], ['tote', 'shopping bag'], ['cardigan', 'knit jacket'], ['shirt', 'button-down'], ['chino', 'khakis'], ['scarf', 'wrap']]
        at('createSearchPin').setActiveChannel('birch-supply')
        for (const queries of pairs) at('createSynonym').createSynonym({ type: 'two_way', queries, leadsTo: [] })
      })
      await visit(merch('/search/synonyms'))
      await say('Merchant', L.limit, { caption: 'Ten synonyms in a trial, and the page counts them' })
      await rest()
      await pause(3400)
      await visit(merch('?tab=search'))
      await say('Merchant', L.locked, { caption: 'A locked page names the package that has it' })
      await page.mouse.move(WIDTH / 2 + 120, HEIGHT / 2 + 60, { steps: FAST ? 2 : 20 })
      await pause(3000)
    }],

    ['Sessions', async () => {
      await inApp((at) => at('setSessions').setSessions('birch-supply', 50000))
      await visit(merch())
      await say('Merchant', L.sessions, { caption: 'Out of sessions: shoppers still search and buy, rules pause' })
      await rest()
      await pause(4200)
    }],

    ['The trial ends', async () => {
      await inApp((at, id) => { at('createTrialAccount').states[id].trialEndsAt = new Date(Date.now() - 86400000).toISOString() }, account)
      await visit(`/accounts/${account}/trial-ended`)
      await say('Merchant', L.ended, { caption: 'What is kept, what stopped, and the plan that brings it back' })
      await rest()
      await pause(4800)
    }],

    ['Packages', async () => {
      await visit(`/accounts/${account}/plans?tab=merchandising&store=${STORE}&feature=report_searches&return=${encodeURIComponent(merch('?tab=search'))}`)
      await say('Merchant', L.packages, { caption: 'The lowest package that keeps what the store has is marked' })
      const essential = button('Select package: Essential')
      await showTop(page.getByRole('heading', { name: 'Choose a package' }), 3600)
      await said(200)
      await click(essential, 900)
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
      await pause(900)
      await say('Merchant', L.commerce, { caption: 'Every Commerce plan includes Merchandising Basic' })
      await click(page.getByRole('tab', { name: 'Commerce Cloud' }).or(page.getByText('Commerce Cloud', { exact: true })).first(), 700)
      await showTop(page.getByRole('heading', { name: 'Choose a plan' }), 2200)
      await said(200)
      await click(button('Select plan: Build'), 900)
    }],

    ['Checkout', async () => {
      await hideCaption()
      const on = page.getByRole('button', { name: /Continue to checkout/ })
      await show(on, 200)
      await click(on, 1200)
      await page.getByText('Payment details').waitFor()
      await say('Merchant', L.checkout, { caption: 'Bought for one store, with a Commerce plan' })
      await page.mouse.move(1240, 260, { steps: FAST ? 2 : 30 })
      await pause(3000)
      await said(200)
      await hideCaption()
      await click(page.getByRole('button', { name: /^Pay/ }), 700)
      await page.locator('.v-otp-input input').first().click()
      await page.keyboard.type('123456', { delay: FAST ? 0 : 110 })
      await pause(300)
      await click(page.getByRole('button', { name: /Approve|Verify|Confirm/ }).last(), 0)
      await page.waitForURL((url) => url.pathname.endsWith('/merchandising'))
      await pause(1000)
    }],

    ['Open again', async () => {
      await button('Set up now').waitFor()
      await say('Merchant', L.twoStep, { caption: 'A paid account sets up two-step sign-in' })
      await click(button('Set up now'), 900)
      await page.locator('.v-otp-input input').first().click()
      await page.keyboard.type('246810', { delay: FAST ? 0 : 110 })
      await page.getByText('Save your recovery codes').waitFor()
      await pause(1000)
      await click(page.getByLabel(/saved these codes/), 400)
      await said(200)
      await hideCaption()
      await click(button('Done'), 900)
      await closeMessages()
      await say('Merchant', L.open, { caption: 'Back on the page that was locked, now open' })
      await rest()
      await pause(2600)
    }],

    ['Billing', async () => {
      await visit(`/accounts/${account}/billing`)
      await say('Merchant', L.billing, { caption: 'Every store with its package, sessions and price' })
      await show(page.getByText('Birch Supply · Essential'), 2600)
    }],

    ['The current app', async () => {
      await visit(`/current/merchandise/${account}/stores/${STORE}/home`, 1800)
      await say('Merchant', L.current, { caption: 'The same account in the current app' })
      await page.mouse.move(300, 520, { steps: FAST ? 2 : 30 })
      await pause(3800)
    }],

    ['Close', async () => {
      await said(300)
      await card('Take the tour', 'future.maropost.com/?tour=merchandising', 'Maropost prototype')
      await say('Merchant', L.close, { caption: false })
      await said(1200)
    }],
  ]
}
