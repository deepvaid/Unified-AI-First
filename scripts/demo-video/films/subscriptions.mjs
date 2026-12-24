/**
 * Subscriptions on the Vitaheal (demo) store: a starter kit that renews as refills, with three
 * orders before the shopper can cancel. The kit's page, its cart and checkout agreement, failed
 * renewals and Maya Reyes's fix, Charge now and the renewal order, the shopper's account page,
 * and the store's subscription settings, which the account page follows. It follows S1 to S6 of
 * "Subscriptions for BKM" in docs/store-builder/vitaheal-demo-script.md (it does not pay at
 * checkout: Henry Walsh, already on the kit, is the subscriber it follows).
 * About 3½ minutes. `npm run demo:film -- --film=subscriptions` (after `npm run build`).
 */
const FAST = process.argv.includes('--fast')

export default function scenes({ page, ORIGIN, ACCOUNT, WIDTH, HEIGHT, pause, caption, card, click, type, moveTo, scrollTo, closeMessages, startFilming }) {
  const SHOP = `/accounts/${ACCOUNT}/sales_channels/vitaheal-demo/storefront`
  const SUBSCRIBERS = `/commerce/${ACCOUNT}/subscriptions/subscribers`
  const tab = (name) => page.getByRole('tab', { name: new RegExp(`^${name}`) })
  const row = (name) => page.locator('main tbody tr', { hasText: name })
  const fact = (label) => page.locator('.sd-facts > div', { hasText: label })
  const button = (name) => page.getByRole('button', { name, exact: true })
  /** Scrolls the window so the element's top lands `offset` pixels below the top of the view. */
  const scrollToTop = async (target, offset, after) => scrollTo(await target.evaluate((el, o) => el.getBoundingClientRect().top + window.scrollY - o, offset), after)

  /**
   * As ctx.moveTo, but the pointer rests just after the element's words, so it points at them
   * without covering a letter. A label/value cell is as wide as its column: its middle can be far
   * from the value, and on a short value it would sit on the words themselves. With `below`, it
   * rests just under the middle of the words instead (beside a chip is its remove button).
   */
  async function pointAt(target, { below = false } = {}) {
    await target.scrollIntoViewIfNeeded()
    await pause(250)
    // The box around the element's text nodes: a block child (a list item) is as wide as the list.
    const spot = await target.evaluate((el, below) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      const range = document.createRange()
      let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent.trim()) continue
        // Words for screen readers only sit in a 1px box: they are not on screen.
        const holder = node.parentElement.getBoundingClientRect()
        if (holder.width <= 1 || holder.height <= 1) continue
        range.selectNodeContents(node)
        const box = range.getBoundingClientRect()
        left = Math.min(left, box.left); top = Math.min(top, box.top)
        right = Math.max(right, box.right); bottom = Math.max(bottom, box.bottom)
      }
      if (left === Infinity) ({ left, top, right, bottom } = el.getBoundingClientRect())
      return below ? { x: (left + right) / 2, y: bottom + 8 } : { x: right + 4, y: (top + bottom) / 2 }
    }, below)
    await page.mouse.move(spot.x, spot.y, { steps: FAST ? 2 : 30 })
  }

  /**
   * As ctx.go, but the new page opens at its top. go() keeps the window's scroll from the page
   * it leaves, so a page reached from a scrolled one would open part way down. The scroll is
   * reset in the same task as the change of page, so no frame shows it.
   */
  async function visit(to, settle = 1400) {
    await closeMessages()
    await page.evaluate(async (p) => {
      await document.querySelector('#app').__vue_app__.config.globalProperties.$router.push(p)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }, to)
    await page.waitForLoadState('networkidle')
    await pause(settle)
  }

  /**
   * Fades the caption out, keeping its words, and waits for the fade, so a caption never sits
   * over the next page (above all when the film moves between the store and the admin).
   */
  async function hideCaption() {
    await page.evaluate(() => {
      document.getElementById('dv-caption')?.classList.remove('is-on')
      document.documentElement.classList.remove('dv-captioned')
    })
    await page.waitForTimeout(FAST ? 60 : 400)
  }

  /** Opens a Vuetify select by its label and picks an option by its exact name. */
  async function choose(label, option) {
    await click(page.locator('.mp-drawer-wrapper .v-select', { hasText: label }), 500)
    await click(page.getByRole('option', { name: option, exact: true }), 700)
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
      await card('Subscriptions: a starter kit that renews as refills', 'The Vitaheal (demo) store and its admin', 'Maropost prototype')
      await startFilming()
      await pause(3000)
    }],

    ['The starter kit', async () => {
      await caption('Shopper', 'In the Sleep collection: the Unwind Starter Kit')
      await page.mouse.move(WIDTH / 2, HEIGHT / 2)
      await pause(900)
      // Straight through the collection to the kit.
      await click(page.locator('.sf-nav a', { hasText: /^Sleep$/ }), 300)
      await click(page.locator('.sf-card', { hasText: 'Unwind Starter Kit' }).first(), 400)
      await page.locator('.sf-plans').waitFor()
      await pause(1000)
      // The title, the kit and the purchase option on one screen, above the caption; the payment
      // marks under Add subscription to cart stay below the screen.
      await scrollToTop(page.locator('.sf-pdp__kit'), 400, 1200)
      await caption('Shopper', 'In this kit: a can of Unwind and two refill bags')
      await pointAt(page.locator('.sf-pdp__kit-list'))
      await pause(2400)
      await caption('Shopper', 'It costs $21.98 less than buying the three on their own')
      await pointAt(page.locator('.sf-pdp__kit-save'))
      await pause(2600)
      await caption('Shopper', 'Not sold on its own: $69.99 for the first delivery instead of $99.99')
      await pointAt(page.locator('.sf-plan__price'))
      await pause(3000)
      await caption('Shopper', 'Each later delivery is 3 × Unwind Refill, at $83.97')
      await pointAt(page.locator('.sf-plan__meta', { hasText: /^Renews as/ }))
      await pause(2800)
      await caption('Shopper', 'Three deliveries first, then the shopper can cancel any time')
      await pointAt(page.locator('.sf-plan__meta', { hasText: /deliveries minimum/ }))
      await pause(3000)
    }],

    ['The cart and the agreement', async () => {
      // Add subscription to cart sits where the caption goes: the caption steps aside for it.
      await hideCaption()
      await click(button('Add subscription to cart'), 600)
      const viewCart = page.locator('.sf-pdp__added a')
      await viewCart.waitFor()
      await click(viewCart, 0)
      const recurring = page.locator('.sf-cart__recurring')
      await recurring.waitFor()
      await caption('Shopper', 'The cart says what each later delivery sends and costs')
      await pointAt(page.locator('.sf-cart__plan', { hasText: /^Renews as/ }))
      await pause(2800)
      await caption('Shopper', 'Then every 3 months: $83.97, the refills’ price, not the kit’s')
      await pointAt(recurring)
      await pause(3000)
      await click(page.getByRole('button', { name: 'Checkout', exact: true }), 0)
      const consent = page.locator('.sf-co__consent label span').first()
      await consent.waitFor()
      await caption('Shopper', 'The agreement names the minimum: cancel after the third delivery')
      await consent.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }))
      await pause(1200)
      await pointAt(consent)
      await pause(3000)
      // The agreement's last line and Pay sit where the caption goes: it steps aside for a moment.
      await hideCaption()
      await pause(1600)
    }],

    ['Failed renewals', async () => {
      await hideCaption()
      await visit(SUBSCRIBERS, 0)
      await page.getByRole('heading', { name: 'Subscribers' }).waitFor()
      await caption('Merchant', 'The merchant sees every subscriber in Commerce')
      await page.mouse.move(WIDTH / 2, HEIGHT / 2, { steps: 20 })
      await pause(2200)
      await click(tab('Failed renewals'), 0)
      await caption('Merchant', 'Failed renewals: why, how many tries, and the next retry')
      await pause(2600)
      await caption('Merchant', 'Noah Patel’s card was declined')
      await pointAt(row('Noah Patel').getByText('Card declined'))
      await pause(2400)
      await click(tab('On hold'), 0)
      await caption('Merchant', 'Maya Reyes’s refill is out of stock, so nothing was charged')
      await pointAt(row('Maya Reyes').getByText('Out of stock'))
      await pause(3000)
    }],

    ['Maya Reyes’s fix', async () => {
      await click(page.getByRole('link', { name: 'Maya Reyes' }), 0)
      const onHold = page.getByText('The last renewal is on hold: out of stock', { exact: true })
      await onHold.waitFor()
      await caption('Merchant', 'Her renewals send Clear Focus Refill, which is out of stock')
      await pause(600)
      await pointAt(onHold)
      await pause(2600)
      await caption('Merchant', 'Swap product: send Clear Focus in its Refill format instead')
      await click(page.locator('.mp-alert').getByRole('button', { name: 'Swap product', exact: true }), 600)
      await choose('Each renewal sends', 'Clear Focus')
      await choose('Variant', 'Refill')
      const sends = page.locator('.mp-drawer-wrapper .mp-alert', { hasText: 'Each renewal sends' })
      await sends.waitFor()
      await caption('Merchant', 'Renewals then send 3 × Clear Focus (Refill), at $81.87')
      await pointAt(sends)
      await pause(2800)
      await click(page.locator('.mp-drawer-wrapper').getByRole('button', { name: 'Swap product', exact: true }), 900)
      await closeMessages()
      await caption('Merchant', 'Retry renewal checks the stock again, then charges')
      await click(button('Retry renewal').first(), 500)
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('button', { name: 'Retry renewal' }).waitFor()
      await pause(1600)
      await click(dialog.getByRole('button', { name: 'Retry renewal' }), 0)
      await page.locator('.mp-toast').getByRole('button', { name: 'View order' }).waitFor()
      await caption('Merchant', 'Charged: her subscription is active again')
      await pointAt(page.locator('main .v-chip', { hasText: /^\s*Active\s*$/ }).first())
      await pause(3000)
    }],

    ['Henry Walsh’s subscription', async () => {
      await hideCaption()
      await visit(SUBSCRIBERS, 0)
      await page.getByRole('heading', { name: 'Subscribers' }).waitFor()
      await type(page.getByRole('textbox', { name: 'Search by name, email or product' }), 'Henry', 600)
      const henry = row('Henry Walsh')
      await henry.waitFor()
      await caption('Merchant', 'Henry Walsh is on the starter kit')
      await pointAt(henry.getByText('Unwind Starter Kit', { exact: true }))
      await pause(2200)
      await click(page.getByRole('link', { name: 'Henry Walsh' }), 400)
      await page.getByRole('heading', { name: /^Subscription S-/ }).waitFor()
      await pause(1200)
      await caption('Merchant', 'It renews as 3 × Unwind Refill, not as another kit')
      await pointAt(fact('Renews as').locator('dd'))
      await pause(2800)
      await caption('Merchant', 'Order 1 of 3: he can cancel after the third')
      await pointAt(fact('Orders').locator('dd'))
      await pause(2800)
    }],

    ['Charge now', async () => {
      await caption('Merchant', 'Charge now places the next order: the refills, at $83.97')
      await click(button('Charge now'), 400)
      const dialog = page.getByRole('dialog')
      await dialog.getByText(/sending 3 × Unwind Refill/).waitFor()
      await pause(2800)
      await click(dialog.getByRole('button', { name: 'Charge now' }), 400)
      await page.locator('.mp-toast').getByRole('button', { name: 'View order' }).waitFor()
      await caption('Merchant', 'Charged: order 2 of 3 is placed')
      await pointAt(fact('Orders').locator('dd'))
      await pause(2800)
    }],

    ['The renewal order', async () => {
      await caption('Merchant', 'The renewal order, for Henry Walsh')
      await click(page.locator('.mp-toast').getByRole('button', { name: 'View order' }), 300)
      await page.getByRole('heading', { name: /^Order #/ }).waitFor()
      await closeMessages()
      await pause(600)
      await pointAt(page.locator('main .text-subtitle-1', { hasText: /^Henry Walsh$/ }))
      await pause(2000)
      const subscription = page.locator('.v-card', { has: page.getByRole('heading', { name: /^Subscription S-/ }) })
      await caption('Merchant', 'Its subscription card says this is order 2')
      // The subscription card, the line and the tags on one screen. Low enough that the
      // timeline's payment line, which names the store's card processor, stays below the screen.
      await scrollToTop(subscription, 180, 1200)
      await pointAt(subscription.locator('dd', { hasText: /^Order \d+$/ }))
      await pause(2800)
      await caption('Merchant', 'One delivery: three Unwind Refills, for $83.97')
      await pointAt(page.locator('main').getByText(/Subscription: 3-month supply \(3 units/).first())
      await pause(3000)
      await caption('Merchant', 'Tagged Subscription and Renewal')
      await pointAt(page.locator('.v-card', { has: page.getByRole('heading', { name: 'Tags' }) }).locator('.v-chip', { hasText: 'Renewal' }), { below: true })
      await pause(2800)
    }],

    ['Henry’s account page', async () => {
      await hideCaption()
      await visit(`${SHOP}/account`, 0)
      await page.locator('#sf-acct-email').waitFor()
      await caption('Shopper', 'On the store, Henry signs in with his email and a code')
      await pause(600)
      await type(page.locator('#sf-acct-email'), 'henry.walsh@example.com', 300)
      await click(button('Email me a code'), 300)
      await type(page.locator('#sf-acct-code'), '123456', 300)
      await click(button('Sign in'), 300)
      await page.locator('.sf-sub').first().waitFor()
      await pause(1600)
      await caption('Shopper', 'His next three deliveries, each with Skip')
      await pointAt(page.locator('.sf-sub__dates'))
      await pause(2800)
      await caption('Shopper', 'He can order now, pause, or change the quantity or address')
      for (const name of ['Order now', 'Pause', 'Change quantity', 'Change address']) {
        await moveTo(button(name))
        await pause(700)
      }
      await pause(1200)
      await caption('Shopper', 'No Cancel yet: the page says when cancelling opens')
      await pointAt(page.locator('.sf-sub__note', { hasText: /cancel/ }))
      await pause(3200)
    }],

    ['Subscription settings', async () => {
      await hideCaption()
      await visit(`/commerce/${ACCOUNT}/subscriptions/settings`, 0)
      await page.getByRole('heading', { name: 'Subscription settings' }).waitFor()
      await caption('Merchant', 'Subscription settings: what subscribers can change themselves')
      await pause(1000)
      for (const label of ['Skip a delivery', 'Pause', 'Change how often it is delivered', 'Change the quantity']) {
        await pointAt(page.locator('.v-switch label', { hasText: new RegExp(`^${label}$`) }))
        await pause(600)
      }
      await pause(1000)
      await caption('Merchant', 'Cancel can’t be switched off: a minimum of orders only delays it')
      await pointAt(page.getByText('Always on. A plan that asks for a number of orders first only delays it.', { exact: true }))
      await pause(3200)
      await caption('Merchant', 'Switch off Skip a delivery, and save')
      await click(page.locator('.v-switch label', { hasText: /^Skip a delivery$/ }), 900)
      await click(button('Save changes'), 1400)
      // Its message closes here, so it does not follow onto the store.
      await closeMessages()
      await pause(500)
    }],

    ['The account page follows', async () => {
      await hideCaption()
      await visit(`${SHOP}/account`, 0)
      const dates = page.locator('.sf-sub__dates')
      await dates.waitFor()
      await caption('Shopper', 'On Henry’s account page, Skip is gone')
      await pause(600)
      await pointAt(dates)
      await pause(3200)
    }],

    ['Close', async () => {
      await card('Where to find it', 'Sleep › Unwind Starter Kit on the store, and Commerce › Subscriptions', 'Maropost prototype')
      await pause(3000)
    }],
  ]
}
