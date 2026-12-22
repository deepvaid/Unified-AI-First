/**
 * Hallonvik Candy (demo), a candy wholesaler that sells to the trade: anyone browses the
 * range and its spec sheets without prices, a shop applies, the team approves it in
 * Commerce › B2B › Business Applications, and the buyer sees prices, orders tubs and cases with
 * Quick order above the $500 minimum, with a PO number and bank transfer. The "Steps" of
 * docs/store-builder/hallonvik-demo-script.md, in one tab: the store's sign-in is kept per
 * tab, so the applicant stays signed in while the film moves to the admin and back.
 * `npm run demo:film -- --film=hallonvik` (after `npm run build`).
 */
export default function scenes({ page, ORIGIN, ACCOUNT, WIDTH, HEIGHT, pause, caption, card, click, type, moveTo, go, text, closeMessages, startFilming }) {
  const SHOP = `/accounts/${ACCOUNT}/sales_channels/hallonvik-demo/storefront`
  // A new shop with an email the seed does not use, so it applies from scratch.
  const APPLICANT = {
    email: 'nora.ellis@example.com',
    firstName: 'Nora',
    lastName: 'Ellis',
    phone: '+1 651 555 0143',
    legalName: 'Lakeside Sweet Shop LLC',
    taxId: '41-5550143',
    street: '215 Main Street South',
    city: 'Stillwater',
    region: 'MN',
    zip: '55082',
  }
  const PO = 'PO-24117'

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
  /** Scrolls the window smoothly to `top` and waits for it to stop. */
  async function scrollWindow(top, after = 1200) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'smooth' }), top)
    await settle()
    await pause(after)
  }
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

  /**
   * Glides the pointer to just after an element's text, so the arrow does not cover it. A
   * label/value row stretches its value across the column, so moveTo (the element's middle)
   * would point at empty space.
   */
  async function pointAt(target) {
    await target.scrollIntoViewIfNeeded()
    await pause(250)
    const { x, y } = await target.evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      const box = range.getBoundingClientRect()
      return { x: box.right + 6, y: box.y + box.height / 2 }
    })
    await page.mouse.move(x, y, { steps: 30 })
  }

  /**
   * Fades the caption out and keeps its words, and waits for the fade, so a caption never sits
   * over the next page. caption(who, '') also hides it, but it blanks the words (and can switch
   * the who) first, so the pill fades out as an empty label.
   */
  async function hideCaption() {
    await page.evaluate(() => {
      document.getElementById('dv-caption')?.classList.remove('is-on')
      document.documentElement.classList.remove('dv-captioned')
    })
    await page.waitForTimeout(process.argv.includes('--fast') ? 60 : 400)
  }

  const navLink = (name) => page.locator('.sfh__link', { hasText: name })
  // The collection has a filter rail and, for small screens, the same filters in a sheet.
  const filter = (name) => page.locator('.sf-filters--rail').getByRole('checkbox', { name: new RegExp(`^${name},`) })
  const row = (name) => page.locator('summary.sf-row__summary', { hasText: name })
  const field = (id) => page.locator(`#sf-ta-${id}`)
  const quantity = (name) => page.getByLabel(`Quantity of ${name}`, { exact: true })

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
      // The admin is signed in as the team member the seed has review Hallonvik's applications,
      // with no portrait: the demo profile is a real person, and the approval would carry their name.
      await page.evaluate(() => {
        const profile = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('userProfile')
        profile.setName('Elin Strand')
        profile.clearAvatar()
      })
      // No-break spaces (\u00a0) keep the last words of a wrapping line together.
      await card('A candy wholesaler that sells to\u00a0the\u00a0trade', 'Hallonvik Candy (demo) shows its range to everyone, and its prices to\u00a0approved\u00a0buyers', 'Maropost prototype')
      await startFilming()
      await pause(4500)
    }],

    ['A trade catalogue', async () => {
      await caption('Shopper', 'A candy maker’s catalogue: for retailers only, as the bar says')
      await page.mouse.move(WIDTH / 2, HEIGHT / 2)
      await pause(600)
      await pointAt(page.locator('.sfh-announce'))
      await pause(2400)
      // Each caption first, then the camera moves to what it is about.
      await caption('Shopper', 'Anyone can browse the range, but no card has a price')
      await showAt(page.locator('.sfs', { hasText: 'Pick and mix tubs' }), 70, 300)
      await page.mouse.move(WIDTH / 2, HEIGHT / 2, { steps: 20 })
      await pause(2800)
      await caption('Shopper', 'How trade works: apply once, then order from $500')
      await showAt(page.locator('.sfs', { hasText: 'How trade works' }), 90, 300)
      await moveTo(page.getByRole('link', { name: /From \$500/ }))
      await pause(2800)
    }],

    ['Filters for retailers', async () => {
      await click(navLink('Pick and mix'), 300)
      await page.getByRole('heading', { name: 'Pick and mix', level: 1 }).waitFor()
      // Step 2 of docs/store-builder/hallonvik-demo-script.md: Sour, then Vegan, then Flavor.
      await caption('Shopper', 'Retailers filter by candy type, flavor and dietary need')
      await pause(1600)
      await scrollWindow(300, 600)
      await click(filter('Sour'), 1200)
      await click(filter('Vegan'), 600)
      await page.locator('.sf-bcard').first().waitFor()
      await caption('Shopper', 'Sour and vegan leaves the raspberry hearts')
      await moveTo(page.locator('.sf-bcard__link', { hasText: 'Sour Raspberry Hearts' }))
      await pause(2400)
      await pointAt(page.locator('.sf-filters--rail').getByText('Flavor', { exact: true }).first())
      await pause(1600)
    }],

    ['Allergens and the spec sheet', async () => {
      // No caption while the filters are cleared and a product opens: the last one was about the filters.
      await hideCaption()
      await click(page.locator('.sf-listing__clear').first(), 1000)
      await click(page.locator('.sf-bcard__link', { hasText: 'Milk Chocolate Toffee Bites' }), 0)
      const hidden = page.locator('.sf-pm__hidden')
      await hidden.waitFor()
      await caption('Shopper', 'Where the price would be, it asks you to sign in or apply')
      await pause(800)
      await moveTo(hidden.getByRole('link', { name: 'Sign in to see prices' }))
      await pause(2400)
      await caption('Shopper', 'Allergens and ingredients first, the allergens in capitals')
      // Up far enough that the ingredients clear the caption.
      await showAt(row('Allergens and ingredients'), 110, 300)
      await moveTo(row('Allergens and ingredients'))
      await pause(1200)
      await pointAt(page.locator('main').getByText('Milk and soy', { exact: true }))
      await pause(2400)
      await caption('Shopper', 'Then the spec sheet: article number, GTIN, case pack, shelf life')
      await showAt(row('Specifications'), 96, 300)
      await moveTo(row('Specifications'))
      await pause(1000)
      await pointAt(page.locator('main').getByText('2736400031181', { exact: true }))
      await pause(3000)
    }],

    ['A shop applies', async () => {
      await caption('Shopper', 'A shop applies for a business account from the product page')
      await scrollWindow(0, 300)
      await click(page.locator('.sf-pm__hidden').getByRole('link', { name: 'Apply for a business account' }), 300)
      await page.getByRole('heading', { name: 'Apply for a business account' }).waitFor()
      await pause(1600)
      await caption('Shopper', 'No password to choose: the buyer signs in with a code')
      await type(field('email'), APPLICANT.email, 300)
      await type(field('firstName'), APPLICANT.firstName, 200)
      await type(field('lastName'), APPLICANT.lastName, 600)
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

    ['The address and the terms', async () => {
      await caption('Shopper', 'Then the business address and the store’s trade terms')
      await showAt(page.locator('#sf-ta-addresses'), 110, 300)
      await type(field('address-line1'), APPLICANT.street, 200)
      await type(field('address-city'), APPLICANT.city, 200)
      await type(field('address-region'), APPLICANT.region, 200)
      await type(field('address-postalCode'), APPLICANT.zip, 600)
      await show(page.locator('.sf-ta__terms'), 1400)
      await click(field('terms'), 600)
      await click(page.getByRole('button', { name: 'Send application' }), 0)
      await page.getByLabel('Verification code', { exact: true }).fill('123456')
      await click(page.getByRole('button', { name: 'Verify and submit' }), 300)
      await page.getByRole('heading', { name: 'Application sent' }).waitFor()
      await scrollWindow(0, 1200)
      await click(page.getByRole('link', { name: 'Go to your account' }), 0)
      const inReview = page.locator('.sf-trade__status', { hasText: 'In review' })
      await inReview.waitFor()
      await caption('Shopper', 'Sent: the account page says it is in review')
      await pointAt(inReview)
      await pause(2600)
    }],

    ['Approved in the admin', async () => {
      // The caption steps aside while the page changes, so the store's words never sit on the admin.
      await hideCaption()
      await go(`/accounts/${ACCOUNT}/wholesale_applications`, 0)
      const storeFilter = page.getByRole('button', { name: 'Filter by Store' })
      await storeFilter.waitFor()
      await caption('Merchant', 'Commerce › B2B › Business Applications covers every store')
      await pause(1600)
      await click(storeFilter, 500)
      await click(page.locator('.mp-toolbar-panel').getByLabel('Hallonvik Candy (demo)'), 600)
      await page.keyboard.press('Escape')
      // Escape hands focus back to the button; a mouse user would see no focus ring there.
      await page.evaluate(() => document.activeElement?.blur())
      const applicant = page.getByRole('link', { name: `${APPLICANT.firstName} ${APPLICANT.lastName}` })
      await applicant.waitFor()
      await caption('Merchant', 'Filtered to Hallonvik: the new shop is first under Pending')
      await moveTo(applicant)
      await pause(2600)
      await click(applicant, 0)
      await page.getByRole('heading', { name: APPLICANT.legalName }).first().waitFor()
      await caption('Merchant', 'Who applied, for which business, and the terms they accepted')
      await pause(2800)
      await click(page.getByRole('button', { name: 'Approve', exact: true }).first(), 0)
      const dialog = page.getByRole('dialog', { name: 'Approve this application?' })
      await dialog.waitFor()
      await caption('Merchant', 'Approve, with Wholesale as the customer group')
      await pause(2200)
      await click(dialog.getByRole('button', { name: 'Approve', exact: true }), 300)
      // The approved application names its approver: the team member signed in for the film.
      const approved = text('Approved').first()
      await approved.waitFor()
      await caption('Merchant', 'Approved: the shop is now a business account')
      await pointAt(approved)
      await pause(2800)
      // Its message is closed here, so it does not follow onto the store.
      const toast = page.locator('.mp-toast').first()
      await closeMessages()
      await toast.waitFor({ state: 'detached' })
    }],

    ['Prices appear', async () => {
      await hideCaption()
      await go(`${SHOP}/account`, 0)
      const status = page.locator('.sf-trade__status', { hasText: 'Approved' })
      await status.waitFor()
      await caption('Shopper', 'Back on the store, the buyer’s account says Approved')
      await pointAt(status)
      await pause(2600)
      await caption('Shopper', 'Now every card shows its trade price, with Add to cart')
      await click(navLink('Pick and mix'), 300)
      await page.locator('.sf-bcard__price').first().waitFor()
      await scrollWindow(300, 300)
      await pointAt(page.locator('.sf-bcard__price').first())
      await pause(3000)
    }],

    ['Quick order', async () => {
      // Through the buyer's account page, which has the Quick order button; no caption on the way.
      const account = page.locator('.sfh__icon--account')
      await moveTo(account)
      await pause(500)
      await hideCaption()
      await click(account, 300)
      const quick = page.locator('main a.sf-button', { hasText: 'Quick order' })
      await quick.waitFor()
      await pause(600)
      await click(quick, 0)
      await page.getByRole('heading', { name: 'Quick order' }).waitFor()
      await caption('Shopper', 'Quick order: the whole range on one page, by the tub and the case')
      await pause(2400)
      await type(quantity('Sour Raspberry Hearts, 2.5 kg tub'), '10', 1200)
      const missing = page.locator('.sf-qo__min')
      await missing.waitFor()
      await caption('Shopper', 'Ten tubs come to $315.00, so it asks for $185.00 more')
      const gummies = quantity('Fruit Gummy Mix, case of 20 × 100 g')
      await showAt(gummies, 110, 300)
      await pointAt(missing)
      await pause(3000)
      await type(gummies, '6', 0)
      await missing.waitFor({ state: 'detached' })
      await caption('Shopper', 'Six cases of fruit gummies bring the order to $513.00')
      await pointAt(page.locator('.sf-qo__total dd'))
      await pause(2800)
    }],

    ['Checkout', async () => {
      await click(page.locator('.sf-qo__add'), 300)
      const checkout = page.getByRole('button', { name: 'Checkout', exact: true })
      await checkout.waitFor()
      await caption('Shopper', 'Ten tubs and six cases in the cart')
      await pause(1800)
      await click(checkout, 0)
      const po = page.locator('#sf-co-po')
      await po.waitFor()
      await caption('Shopper', 'A trade order: the buyer adds their own PO number')
      // Contact at the top: the express wallet buttons above it go off the screen.
      await showAt(page.getByRole('heading', { name: 'Contact' }), 40, 1200)
      await type(po, PO, 1400)
      await caption('Shopper', 'Bank transfer is offered to approved buyers only')
      const bank = page.locator('.sf-co__option-head', { hasText: 'Bank transfer' })
      await show(bank, 600)
      await click(bank, 1800)
      // Place order is the last thing on the page, under where the caption goes, so the caption steps aside.
      const place = page.getByRole('button', { name: 'Place order' })
      await hideCaption()
      await show(place, 400)
      await click(place, 0)
      await page.locator('#sf-co-done').waitFor()
      await caption('Shopper', 'Placed: it ships once the transfer has arrived')
      await scrollWindow(0, 300)
      await pointAt(page.locator('.sf-co__done').getByText('Bank transfer — awaiting payment', { exact: true }))
      await pause(2800)
    }],

    ['The order in Commerce', async () => {
      // The confirmation's link opens the order in a new tab; the film opens it in this one.
      // It sits at the foot of the page, under where the caption goes, so the caption steps aside.
      const link = page.getByRole('link', { name: 'the order in Commerce' })
      await hideCaption()
      await show(link, 300)
      await moveTo(link)
      await pause(1600)
      await go(await link.getAttribute('href'), 0)
      const poValue = page.locator('main').getByText(PO, { exact: true }).first()
      await poValue.waitFor()
      await caption('Merchant', 'In Commerce, the order is tagged Wholesale, with the buyer’s PO number')
      await pause(800)
      await moveTo(page.locator('main .v-chip', { hasText: 'Wholesale' }).first())
      await pause(2000)
      await pointAt(poValue)
      await pause(2400)
      await caption('Merchant', 'Its payment stays pending until the transfer arrives')
      await pointAt(page.locator('.od-sidebar').getByText('Pending', { exact: true }).first())
      await pause(3000)
    }],

    ['Close', async () => {
      await card('Where to find it', 'Sales channels › Hallonvik Candy (demo), and Commerce › B2B › Business Applications', 'Maropost prototype')
      await pause(3000)
    }],
  ]
}
