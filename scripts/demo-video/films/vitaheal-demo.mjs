/**
 * The sales film of the Vitaheal (demo) store: the home page with its running campaign counting
 * down, a product page that tells the product's story (the storytelling sections, 2026-12-11), a
 * shopper who subscribes from the bar at the foot of the window with a campaign code, manages the
 * subscription and asks the store's assistant; the merchant sees the order, runs a campaign,
 * connects Merchandising, and a new synonym reaches the store at once. Steps 1 to 11 of
 * docs/store-builder/vitaheal-demo-script.md, in one tab, on the sections drawing (re-recorded
 * 2026-12-11; the earlier take showed the classic look). About four minutes.
 * `npm run demo:video` (builds the app first).
 */
export default function scenes({ page, ORIGIN, ACCOUNT, WIDTH, HEIGHT, pause, caption, card, click, type, moveTo, go, scrollTo, text, startFilming }) {
  const STORE = `/accounts/${ACCOUNT}/sales_channels/vitaheal-demo`
  const SHOP = `${STORE}/storefront`
  // The header's search field (the sections drawing draws one for each width; the one on screen).
  const searchBox = () => page.getByLabel('Search the store').filter({ visible: true }).first()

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
  /** Scrolls the window smoothly until the element is in the middle of the screen, clear of the caption. */
  async function show(target, after = 900) {
    await target.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    await settle()
    await pause(after)
  }
  /** Glides the pointer to just right of an element's words (under a field), so it does not cover them. */
  async function pointAt(target) {
    await target.scrollIntoViewIfNeeded()
    await pause(250)
    const at = await target.evaluate((el) => {
      if (el.matches('input, textarea')) {
        const field = el.getBoundingClientRect()
        return { x: field.left + 40, y: field.bottom + 14 }
      }
      const range = document.createRange()
      range.selectNodeContents(el)
      const box = range.getBoundingClientRect()
      return { x: box.right + 10, y: box.top + box.height / 2 }
    })
    await page.mouse.move(at.x, at.y, { steps: 30 })
  }
  /**
   * Moves to another page with the caption out of the way: the old caption fades before the page
   * changes, and the new one appears once the page shows `ready`, so no caption ever sits over the
   * other side's page (the store and the admin are two tabs in real use).
   */
  async function cut(to, who, line, ready, after = 600) {
    await caption(who, '')
    await pause(350)
    await go(to, 0)
    await ready.waitFor()
    await pause(after)
    await caption(who, line)
  }

  return [
    ['Title', async () => {
      await page.goto(`${ORIGIN}${SHOP}`)
      await page.waitForLoadState('networkidle')
      await card('Vitaheal', 'A subscription store on Maropost', 'Demo walkthrough')
      await startFilming()
      await pause(4200)
    }],

    ['The store', async () => {
      await caption('Shopper', 'A store that looks like the brand')
      await page.mouse.move(WIDTH / 2, HEIGHT / 2)
      await pause(2200)
      // The store's promises scroll under the banner; then its goals and range.
      await show(page.locator('.sfm'), 1800)
      await scrollTo(1500, 2200)
      await show(page.locator('.sfbp'), 2200)
      // The running campaign, counting down to its end, with its code one click away.
      await caption('Shopper', '')
      await show(page.locator('.sfcb'), 300)
      await caption('Shopper', 'The running campaign counts down, its code one click away')
      await pause(1600)
      await click(page.locator('.sfcb__code'), 2400)
      await caption('Shopper', 'The store’s figures, and its customers in their own words')
      await show(page.locator('.sft'), 2200)
      await show(page.locator('.sfq'), 2600)
      await caption('Shopper', '')
      await scrollTo(0, 1400)
      // Into the Sleep goal from the carousel of goals.
      const sleep = page.locator('section', { hasText: 'Shop by goal' }).locator('a[href$="/collections/sleep"]').first()
      await show(sleep, 600)
      await click(sleep, 2000)
      // Unwind itself, not the Unwind Starter Kit beside it. Its page opens without the home page's caption.
      const unwind = page.locator('article').filter({ has: page.getByText('Unwind', { exact: true }) }).first()
      await show(unwind, 400)
      await moveTo(unwind)
      await click(unwind.getByRole('link', { name: 'Unwind', exact: true }).first(), 900)
    }],

    ['Subscribe and save', async () => {
      await page.locator('.sf-plan').first().waitFor()
      await caption('Shopper', 'Subscribe and save: the shopper picks a plan')
      // The plans to the middle of the screen, so the caption never covers the one being pressed.
      await show(page.locator('.sf-plan').nth(1), 700)
      await click(page.locator('.sf-plan').nth(1), 1300)
      await click(page.locator('.sf-plan').nth(0), 1300)
    }],

    ['The details', async () => {
      // The rows under the buy box, drawn rich: each says what it holds before it opens.
      await caption('Shopper', '')
      await show(page.locator('.sf-rows'), 300)
      await caption('Shopper', 'Every detail in a row that says what it holds')
      await pause(2200)
      const howTo = page.locator('.sf-row__summary', { hasText: 'How to use' })
      await click(howTo, 2400)
      const plans = page.locator('.sf-row__summary', { hasText: 'How subscriptions work' })
      await show(plans, 300)
      await caption('Shopper', 'How to use it in steps, and the plans side by side')
      await click(plans, 3000)
    }],

    ['The product’s story', async () => {
      await caption('Shopper', '')
      await show(page.locator('.sfp'), 300)
      await caption('Shopper', 'Under the buy box, the product tells its own story')
      await pause(2600)
      await show(page.locator('.sfbp'), 2400)
      await caption('Shopper', 'What is in every serving, read off the label')
      await show(page.locator('.sfg'), 2800)
      await caption('Shopper', 'How the store compares, point by point')
      await show(page.locator('.sfc'), 3000)
      await caption('Shopper', 'The product’s reviews, and the store’s questions answered')
      await show(page.locator('.sfq'), 2400)
      const question = page.locator('.sff__question').first()
      await show(question, 600)
      await click(question, 2600)
      // The bar at the foot of the window has kept the plan and the price all along.
      await caption('Shopper', 'Add to cart stays at hand, with the plan the shopper chose')
      const add = page.locator('.sf-pm-bar__add')
      await moveTo(add)
      await pause(1400)
      await click(add, 1600)
    }],

    ['Subscribe with a campaign code', async () => {
      await caption('Shopper', '')
      await click(page.getByRole('link', { name: /^Cart/ }).first(), 0)
      await page.getByLabel('Discount code').waitFor()
      await pause(500)
      await caption('Shopper', 'A campaign code takes 15% off the first order')
      await type(page.getByLabel('Discount code'), 'WINTER15', 300)
      // Applied with Enter: Apply turns into Remove, and a pointer resting there would look as if it pressed it.
      await page.keyboard.press('Enter')
      await pointAt(page.locator('.sf-cart__discount dd'))
      await pause(2600)
      await caption('Shopper', '')
      await click(page.getByRole('button', { name: 'Checkout', exact: true }), 0)
    }],

    ['Checkout', async () => {
      await page.locator('#sf-co-email').waitFor()
      await pause(500)
      await caption('Shopper', 'Checkout in US dollars, by card, Apple Pay or Google Pay')
      await pause(2600)
      // The agreement and Pay are at the foot of the page, where the caption sits: it steps aside
      // while the shopper reads the agreement, ticks it and pays.
      await caption('Shopper', '')
      await show(page.locator('#sf-co-consent'), 500)
      await click(page.locator('#sf-co-consent'), 1800)
      await click(page.locator('.sf-button--block'), 600)
      await text('Payment received').first().waitFor()
      await pause(400)
      await caption('Shopper', 'Paid: the order is placed and the subscription has started')
      await pause(3800)
    }],

    ['The shopper manages the subscription', async () => {
      await caption('Shopper', '')
      await click(page.getByRole('link', { name: 'Manage your subscription' }), 0)
      const skip = page.getByRole('button', { name: /^Skip the delivery of/ }).first()
      await skip.waitFor()
      await pause(500)
      await caption('Shopper', 'Shoppers manage their own subscription')
      await pause(3000)
      // The first of the next three deliveries on the subscription card (StorefrontSubscriptionCard).
      await click(skip, 2000)
      await click(page.getByRole('button', { name: 'Skip this delivery' }), 3000)
    }],

    ['The assistant', async () => {
      await caption('Shopper', 'An assistant that knows the shopper’s orders')
      await click(page.locator('.sf-chat__launcher'), 1400)
      await click(page.locator('.sf-chat__prompt', { hasText: 'Where is my order?' }), 3800)
      await caption('Shopper', 'It suggests products for a wellness need')
      await type(page.locator('.sf-chat__field'), 'I am always tired in the afternoon', 300)
      await click(page.locator('.sf-chat__send'), 4800)
      await click(page.locator('.sf-chat__close'), 700)
    }],

    ['The merchant sees the order', async () => {
      const newest = page.locator('main tbody tr').first()
      await cut(`/commerce/${ACCOUNT}/orders`, 'Merchant', 'The order is in Commerce, with the shopper’s address and the code', newest, 1200)
      await click(newest, 2600)
      await page.locator('main').getByText('WINTER15').first().scrollIntoViewIfNeeded()
      await pause(3200)
      // Back to the top of the order before leaving it, so the next page opens at its own top.
      await caption('Merchant', '')
      await scrollTo(0, 900)
      const ava = page.locator('main tbody tr', { hasText: 'Ava Brown' }).first()
      await cut(`/commerce/${ACCOUNT}/subscriptions/subscribers`, 'Merchant', 'The new subscriber: skip, pause or charge now from the admin', ava, 1600)
      await click(ava, 3800)
    }],

    ['A campaign for one store', async () => {
      const actions = page.getByRole('button', { name: 'Campaign actions for Winter wellness week' })
      await caption('Merchant', '')
      await scrollTo(0, 600)
      await cut(`${STORE}/campaigns`, 'Merchant', 'Run a campaign for one store: a message, a code, and its results', actions, 800)
      await pause(3000)
      await click(actions, 1300)
      await caption('Merchant', '')
      await click(page.getByRole('menuitem', { name: /Announce by email/ }), 0)
      await page.getByLabel('Subject *').waitFor()
      await pause(600)
      await caption('Merchant', 'One click drafts the email: the offer, and the code in its preheader')
      await pointAt(page.getByLabel('Preheader'))
      await pause(3400)
      await click(page.getByRole('button', { name: 'Continue' }), 0)
      const sources = page.getByText(/contacts across \d+ source/)
      await sources.waitFor()
      await caption('Merchant', 'Addressed to this store’s own customers')
      await pointAt(sources)
      await pause(3600)
    }],

    ['Connect Merchandising', async () => {
      const connect = page.getByRole('button', { name: 'Connect Merchandising' })
      await cut(`${STORE}/merchandising`, 'Merchant', 'Connect Merchandising to the store in one click', connect, 800)
      await pause(1200)
      await click(connect, 600)
      await text('Search and recommendations are live on this store').waitFor()
      await caption('Merchant', 'Seventeen products synced: search and recommendations are on')
      await pause(3800)
    }],

    ['Search and recommendations on the store', async () => {
      await cut(SHOP, 'Shopper', 'The store now has search, with the merchant’s pinned product first', searchBox(), 900)
      await type(searchBox(), 'sleep')
      await page.keyboard.press('Enter')
      await pause(3600)
      await caption('Shopper', '“tired” finds energy and focus, through a synonym')
      // The results page's own field, named "Search again" once it holds a search.
      await type(page.getByLabel('Search again'), 'tired')
      await page.keyboard.press('Enter')
      await pause(3800)
      const related = page.locator('#sf-pdp-related')
      await cut(`${SHOP}/products/unwind-2001`, 'Shopper', 'Recommendations chosen by the store’s engine', related, 300)
      // The row's heading near the top, so its products, names and prices sit clear of the caption.
      await related.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 110, behavior: 'smooth' }))
      await settle()
      await pause(3800)
    }],

    ['Change a rule, the store follows', async () => {
      const add = page.getByRole('button', { name: 'Add new' })
      await cut(`${STORE}/merchandising/search/synonyms`, 'Merchant', 'Add a synonym in Merchandising', add, 900)
      await click(add, 1300)
      await type(page.getByLabel('Queries *'), 'knackered', 200)
      await page.keyboard.press('Enter')
      await type(page.getByLabel('Leads to'), 'energy', 200)
      await page.keyboard.press('Enter')
      await pause(700)
      await click(page.getByRole('button', { name: 'Add synonym' }), 2400)
      // Up by the header, so the store does not open with the pointer on its chat button.
      await page.mouse.move(WIDTH * 0.62, 70, { steps: 20 })
      await cut(SHOP, 'Shopper', 'The store follows at once', searchBox(), 700)
      await type(searchBox(), 'knackered')
      await page.keyboard.press('Enter')
      await pause(4200)
    }],

    ['Close', async () => {
      await card('One platform', 'Store, subscriptions, service, marketing and merchandising, working together', 'Maropost')
      await pause(5200)
    }],
  ]
}
