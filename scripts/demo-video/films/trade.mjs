/**
 * Business accounts on Vitaheal: a business applies on the store, the team approves it in
 * Commerce › B2B › Business Applications, and the buyer orders at trade prices with Quick order, a
 * PO number and bank transfer. Steps T1 to T7 of docs/store-builder/vitaheal-demo-script.md,
 * in one tab: the store's sign-in is kept per tab, so the applicant stays signed in while
 * the film moves to the admin and back.
 * `npm run demo:film -- --film=trade` (after `npm run build`).
 */
const FAST = process.argv.includes('--fast')

export default function scenes({ page, ORIGIN, ACCOUNT, pause, caption, card, click, type, moveTo, go, text, startFilming }) {
  const STORE = `/accounts/${ACCOUNT}/sales_channels/vitaheal-demo`
  const SHOP = `${STORE}/storefront`
  // A new business with an email the seed does not use, so it applies from scratch.
  const APPLICANT = {
    email: 'lena.brooks@example.com',
    firstName: 'Lena',
    lastName: 'Brooks',
    phone: '+1 720 555 0187',
    legalName: 'Juniper Lane Physio LLC',
    taxId: '84-5550187',
    street: '410 Pearl Street',
    city: 'Boulder',
    region: 'CO',
    zip: '80302',
  }
  const PO = 'PO-2026-118'
  const ELECTROLYTES = 'Quantity of Vitaheal Electrolytes, Lemon & Ginger'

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
  /** Scrolls the window smoothly until the element's top is `top` pixels below the top of the screen. */
  async function showAt(target, top, after = 1200) {
    await target.evaluate((el, y) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - y, behavior: 'smooth' }), top)
    await settle()
    await pause(after)
  }
  /** Scrolls the window smoothly until the element is in the middle of the screen, clear of the caption. */
  async function show(target, after = 1200) {
    await target.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    await settle()
    await pause(after)
  }
  /** Scrolls the window smoothly to the end of the page, where the footer's trade links are. */
  async function toFooter(after = 900) {
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' }))
    await settle()
    await pause(after)
  }
  /**
   * Glides the pointer to the words of an element (or of one phrase in it) without covering
   * them: the tip rests just right of the text, or just under the end of the phrase.
   */
  async function pointAt(target, { phrase, below = false } = {}) {
    await target.scrollIntoViewIfNeeded()
    await pause(250)
    const box = await target.evaluate((el, words) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      if (words) {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const at = node.textContent.indexOf(words)
          if (at >= 0) { range.setStart(node, at); range.setEnd(node, at + words.length); break }
        }
      }
      const { left, right, top, bottom } = range.getBoundingClientRect()
      return { left, right, top, bottom }
    }, phrase)
    const [x, y] = below ? [box.right - 8, box.bottom + 3] : [box.right + 8, (box.top + box.bottom) / 2]
    // As the recorder's moveTo glides: a short hop in a --fast check run.
    await page.mouse.move(x, y, { steps: FAST ? 2 : 30 })
  }
  const tradeLink = (name) => page.getByRole('navigation', { name: 'Trade' }).getByRole('link', { name })
  const field = (id) => page.locator(`#sf-ta-${id}`)

  /**
   * Fades the caption out, keeping its words, and waits for the fade, so the old caption never
   * sits over the next page. caption(who, '') blanks the words first, so the pill fades out empty.
   */
  async function hideCaption() {
    await page.evaluate(() => {
      document.getElementById('dv-caption')?.classList.remove('is-on')
      document.documentElement.classList.remove('dv-captioned')
    })
    await page.waitForTimeout(FAST ? 60 : 400)
  }

  return [
    ['Title', async () => {
      await page.goto(`${ORIGIN}${SHOP}`)
      await page.waitForLoadState('networkidle')
      // The store keeps the scroll position when it moves to another of its pages; a
      // shopper's browser would open the new page at its top, so the film does that.
      await page.evaluate(() => {
        const router = document.querySelector('#app').__vue_app__.config.globalProperties.$router
        router.afterEach((to, from) => {
          if (to.path !== from.path) queueMicrotask(() => window.scrollTo({ top: 0, behavior: 'instant' }))
        })
      })
      // The admin is signed in as the team member the seed has review Vitaheal's applications, with
      // no portrait: the demo profile is a real person, and the approval would carry their name.
      await page.evaluate(() => {
        const profile = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('userProfile')
        profile.setName('Maja Lindqvist')
        profile.clearAvatar()
      })
      await card('Business accounts', 'A business applies, is approved, and orders at trade prices', 'Maropost prototype')
      await startFilming()
      await pause(3000)
    }],

    ['A business applies', async () => {
      await caption('Shopper', 'A business applies for a business account from the store’s footer')
      await page.mouse.move(800, 450)
      await pause(1600)
      await toFooter()
      await click(tradeLink('Business accounts'), 300)
      await page.getByRole('heading', { name: 'Apply for a business account' }).waitFor()
      await pause(1800)
      await caption('Shopper', 'No password to choose: the buyer signs in with a code')
      await type(field('email'), APPLICANT.email, 300)
      await type(field('firstName'), APPLICANT.firstName, 200)
      await type(field('lastName'), APPLICANT.lastName, 900)
    }],

    ['The business', async () => {
      await caption('Shopper', 'This store asks for a phone number and a tax ID')
      await type(field('phone'), APPLICANT.phone, 300)
      await showAt(page.locator('#sf-ta-business'), 110, 300)
      await type(field('legalName'), APPLICANT.legalName, 300)
      await moveTo(field('businessType'))
      await pause(300)
      await field('businessType').selectOption('company')
      await pause(500)
      await type(field('taxId'), APPLICANT.taxId, 900)
    }],

    ['The address', async () => {
      await caption('Shopper', 'Then the business address')
      await showAt(page.locator('#sf-ta-addresses'), 110, 300)
      await type(field('address-line1'), APPLICANT.street, 200)
      await type(field('address-city'), APPLICANT.city, 200)
      await type(field('address-region'), APPLICANT.region, 200)
      await type(field('address-postalCode'), APPLICANT.zip, 900)
    }],

    ['Trade terms', async () => {
      await caption('Shopper', 'The buyer accepts the store’s trade terms and sends it')
      await show(page.locator('.sf-ta__terms'), 300)
      await pointAt(page.getByRole('heading', { name: 'Trade terms' }))
      await pause(1500)
      // Vitaheal asks every applicant for a resale certificate: the film attaches the app's own sample file.
      await page.locator('#sf-ta-doc-resale-certificate').setInputFiles('public/storefront/trade-docs/sample-resale-certificate.pdf')
      await click(field('terms'), 700)
      await click(page.getByRole('button', { name: 'Send application' }), 300)
      await page.getByLabel('Verification code', { exact: true }).fill('123456')
      await click(page.getByRole('button', { name: 'Verify and submit' }), 300)
      await page.getByRole('heading', { name: 'Application sent' }).waitFor()
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
      await settle()
      await pause(1200)
      await click(page.getByRole('link', { name: 'Go to your account' }), 0)
      const inReview = page.locator('.sf-trade__status', { hasText: 'In review' })
      await inReview.waitFor()
      await caption('Shopper', 'Sent: the account page says it is in review')
      await pointAt(inReview)
      await pause(3000)
    }],

    ['The team reviews it', async () => {
      await hideCaption()
      await go(`/accounts/${ACCOUNT}/wholesale_applications`, 300)
      const row = page.getByRole('link', { name: `${APPLICANT.firstName} ${APPLICANT.lastName}` })
      await row.waitFor()
      await caption('Merchant', 'In Commerce › B2B › Business Applications, it waits under Pending')
      await pause(1200)
      await pointAt(row)
      await pause(2200)
      await click(row, 300)
      await page.getByRole('heading', { name: APPLICANT.legalName }).first().waitFor()
      await caption('Merchant', 'Who applied, for which business, and the terms they accepted')
      await pointAt(page.locator('main').getByText('Trade terms accepted', { exact: true }))
      await pause(3200)
    }],

    ['Approve', async () => {
      await caption('Merchant', 'Approving puts the buyer in the Wholesale group, at 30% off')
      await click(page.getByRole('button', { name: 'Approve', exact: true }).first(), 400)
      const dialog = page.getByRole('dialog', { name: 'Approve this application?' })
      const discount = dialog.getByText('30% off', { exact: false })
      await discount.waitFor()
      await pointAt(discount)
      await pause(2400)
      await click(dialog.getByRole('button', { name: 'Approve', exact: true }), 300)
      const approved = text('Approved', true).first()
      await approved.waitFor()
      await caption('Merchant', 'Approved: the buyer is now a business account')
      await pointAt(approved)
      await pause(2800)
    }],

    ['Trade prices on the store', async () => {
      await hideCaption()
      await go(`${SHOP}/account`, 0)
      // By its class: the caption says the same words.
      const on = page.locator('.sf-trade__text', { hasText: 'Trade prices are on' })
      await on.waitFor()
      await caption('Shopper', 'Back on the store, the buyer’s account says trade prices are on')
      await pointAt(on, { phrase: 'Trade prices are on.', below: true })
      await pause(2800)
      await hideCaption()
      await go(`${SHOP}/products/vitaheal-electrolytes-2005`, 0)
      const usual = page.locator('.sf-pdp__was')
      await usual.waitFor()
      await caption('Shopper', 'Every product shows the trade price, with the usual price struck through')
      await pointAt(usual)
      await pause(3200)
    }],

    ['Quick order', async () => {
      // Through the buyer's account page, which has the Quick order button; no caption on the way.
      const account = page.getByRole('link', { name: 'Account', exact: true })
      await moveTo(account)
      await pause(500)
      await hideCaption()
      await click(account, 300)
      const quick = page.locator('.sf-trade__actions a', { hasText: 'Quick order' })
      await quick.waitFor()
      await pause(500)
      await click(quick, 0)
      await page.getByRole('heading', { name: 'Quick order' }).waitFor()
      await caption('Shopper', 'Quick order: the whole order on one page, at trade prices')
      await pause(2600)
      const qty = page.getByLabel(ELECTROLYTES, { exact: true })
      await showAt(qty, 170, 500)
      await type(qty, '5', 300)
      const missing = page.locator('.sf-qo__min')
      await missing.waitFor()
      await caption('Shopper', 'Under the store’s $250 minimum, it says how much is missing')
      await pointAt(missing)
      await pause(3200)
      await type(qty, '15', 300)
      await missing.waitFor({ state: 'detached' })
      await caption('Shopper', 'Fifteen boxes clear the minimum')
      await pointAt(page.locator('.sf-qo__total dd'))
      await pause(2400)
    }],

    ['Checkout', async () => {
      const add = page.getByRole('button', { name: 'Add to cart' })
      await show(add, 300)
      await click(add, 300)
      const checkout = page.getByRole('button', { name: 'Checkout', exact: true })
      await checkout.waitFor()
      await caption('Shopper', 'In the cart, every line keeps its trade price')
      await pointAt(page.getByText(/^\$[\d.,]+ each$/).first())
      await pause(2400)
      await click(checkout, 300)
      const po = page.locator('#sf-co-po')
      await po.waitFor()
      await caption('Shopper', 'At checkout the buyer adds their own PO number')
      // Contact at the top: the express wallet buttons above it go off the screen.
      await showAt(page.getByRole('heading', { name: 'Contact' }), 40, 1200)
      await type(po, PO, 1400)
      await caption('Shopper', 'Bank transfer is offered to approved buyers only')
      const bank = page.locator('.sf-co__option-head', { hasText: 'Bank transfer' })
      await show(bank, 600)
      await click(bank, 1600)
      const place = page.getByRole('button', { name: 'Place order' })
      // The button is at the very end of the page, where the caption sits: hide it for the click.
      await hideCaption()
      await show(place, 400)
      await click(place, 300)
      await page.locator('#sf-co-done').waitFor()
      // The receipt takes focus where the Place order button was; show it from its top.
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
      await settle()
      await caption('Shopper', 'The order is placed, and ships once the transfer arrives')
      await pointAt(page.locator('.sf-receipt__facts dd', { hasText: 'Bank transfer' }))
      await pause(3400)
    }],

    ['The order in Commerce', async () => {
      await hideCaption()
      await go(`/commerce/${ACCOUNT}/orders`, 0)
      // The buyer's row, not the first row: the first can still be a loading placeholder.
      const newest = page.locator('main tbody tr', { hasText: `${APPLICANT.firstName} ${APPLICANT.lastName}` }).first()
      await newest.waitFor()
      await caption('Merchant', 'In Commerce › Orders, the trade order is the newest')
      await pointAt(newest.getByText(`${APPLICANT.firstName} ${APPLICANT.lastName}`, { exact: true }))
      await pause(2200)
      await click(newest, 300)
      const poValue = page.locator('main').getByText(PO, { exact: true }).first()
      await poValue.waitFor()
      await caption('Merchant', 'It is tagged Wholesale and carries the buyer’s PO number')
      await pause(800)
      await pointAt(page.locator('main .v-chip', { hasText: 'Wholesale' }).first())
      await pause(2000)
      await pointAt(poValue)
      await pause(2400)
      await caption('Merchant', 'Its payment stays pending until the transfer arrives')
      await pointAt(page.locator('.od-sidebar').getByText('Pending', { exact: true }).first())
      await pause(3000)
    }],

    ['Close', async () => {
      await card('Where to find it', 'The store’s footer, and Commerce › B2B › Business Applications', 'Maropost prototype')
      await pause(3000)
    }],
  ]
}
