/**
 * The health and supplements theme on Vitaheal (demo): the home page's quality badges,
 * the Unwind product page (stars, badges, format, supplement facts, other ingredients,
 * how to use, warnings, questions, the FDA statement, reviews), a badge's Quality and testing
 * section, the Subscription collection's Subscribe and save, and the store chat.
 * About 115 seconds. `npm run demo:film -- --film=health` (after `npm run build`).
 */
export default function scenes({ page, ORIGIN, ACCOUNT, WIDTH, HEIGHT, pause, caption, card, click, type, moveTo, scrollTo, startFilming }) {
  const SHOP = `/accounts/${ACCOUNT}/sales_channels/vitaheal-demo/storefront`
  const nav = (label) => page.locator('.sf-nav a', { hasText: new RegExp(`^${label}$`) })
  const row = (title) => page.locator('.sf-row__summary', { hasText: title })
  // The format's choices are labels around a hidden radio: point at the label.
  const format = (value) => page.locator('.sf-vp__value', { hasText: new RegExp(`^${value}`) })
  /** Waits until an element (by default the page, as it scrolls) has stopped moving on screen. */
  const settled = (target = page.locator('body')) => target.evaluate(async (el) => {
    const top = () => el.getBoundingClientRect().top
    await new Promise((resolve) => setTimeout(resolve, 300))
    for (let last = null; last !== top();) {
      last = top()
      await new Promise((resolve) => setTimeout(resolve, 150))
    }
  })
  /** Glides the pointer to just after an element's text (a heading is as wide as its column). */
  const pointBeside = async (target) => {
    const at = await target.evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      const box = range.getBoundingClientRect()
      return { x: box.right + 16, y: box.top + box.height / 2 }
    })
    await page.mouse.move(at.x, at.y, { steps: 30 })
  }
  /** Smooth-scrolls the window until the element sits where `block` says, then waits. */
  const show = async (target, block = 'center', after = 1400) => {
    await target.evaluate((el, b) => el.scrollIntoView({ behavior: 'smooth', block: b }), block)
    await pause(after)
  }
  /** Smooth-scrolls the window until the element's top is `offset` px below the top of the page, then waits. */
  const showAt = async (target, offset = 96, after = 1400) => {
    await target.evaluate((el, o) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - o, behavior: 'smooth' }), offset)
    await pause(after)
  }

  return [
    ['Title', async () => {
      await page.goto(`${ORIGIN}${SHOP}`)
      await page.waitForLoadState('networkidle')
      await card('A health and supplements store', 'Vitaheal (demo): badges, supplement facts, reviews and a store chat', 'Maropost prototype')
      await startFilming()
      await pause(3000)
    }],

    ['The home page', async () => {
      await caption('Shopper', 'The home page of a supplements store')
      await page.mouse.move(WIDTH / 2, HEIGHT / 2)
      await pause(2400)
      await show(page.locator('.sf-trust'), 'center', 1200)
      await caption('Shopper', 'Under the banner, a strip of quality badges')
      const badges = page.locator('.sf-trust__item')
      await moveTo(badges.first())
      await pause(900)
      await moveTo(badges.last())
      await pause(1800)
    }],

    ['Stars, reviews and badges', async () => {
      await caption('Shopper', 'From the menu: Sleep, then Unwind')
      await scrollTo(0, 900)
      await click(nav('Sleep'), 1400)
      await click(page.locator('.sf-card').filter({ has: page.locator('.sf-card__name', { hasText: /^Unwind$/ }) }), 600)
      await page.locator('.sf-pdp__title', { hasText: 'Unwind' }).waitFor()
      await pause(800)
      await caption('Shopper', 'Stars, the number of reviews, and the product’s badges')
      await moveTo(page.locator('.sf-pdp__rating'))
      await pause(1600)
      await moveTo(page.locator('.sf-pdp__info .sf-claims'))
      await pause(2000)
    }],

    ['Can or bag', async () => {
      // The price high enough that the format and all three purchase options sit above the caption,
      // and low enough that the payment marks under Add to cart stay below the screen.
      await showAt(page.locator('.sf-pdp__price'), 210, 900)
      await caption('Shopper', 'Can or bag: the price and the plans follow the choice')
      await pointBeside(page.locator('.sf-pdp__price'))
      await pause(900)
      await click(format('Can'), 500)
      await page.locator('.sf-pdp__price', { hasText: '$41.99' }).waitFor()
      await pointBeside(page.locator('.sf-pdp__price'))
      await pause(1600)
      await click(format('Bag'), 500)
      await page.locator('.sf-pdp__price', { hasText: '$39.99' }).waitFor()
      await pointBeside(page.locator('.sf-pdp__price'))
      await pause(1600)
    }],

    ['Supplement facts', async () => {
      await caption('Shopper', 'Supplement facts, as a table like the label')
      // The row near the top first, so the payment marks above it are off the screen as it opens.
      await showAt(row('Supplement facts'), 110, 600)
      await click(row('Supplement facts'), 2800)
    }],

    ['Ingredients, how to use, warnings, FAQ', async () => {
      await caption('Shopper', 'Then the other ingredients, how to use it, warnings and a few questions')
      // The first row near the top, so all four open in view, above the caption.
      await showAt(row('Other ingredients'), 72, 900)
      await click(row('Other ingredients'), 1300)
      await click(row('How to use'), 1300)
      await click(row('Warnings'), 1300)
      await click(row('FAQ'), 2600)
    }],

    ['The FDA statement and reviews', async () => {
      await caption('Shopper', 'Under the rows, the FDA statement for supplements')
      await show(page.locator('.sf-pdp__disclaimer'), 'center', 900)
      await moveTo(page.locator('.sf-pdp__disclaimer'))
      await pause(2200)
      await caption('Shopper', 'Three reviews under the product')
      await show(page.locator('.sf-pdp__reviews'), 'center', 900)
      await moveTo(page.locator('.sf-pdp__reviews .sf-review').nth(1))
      await pause(2600)
    }],

    ['Quality and testing', async () => {
      await caption('Shopper', 'Each badge leads to the Quality and testing page')
      await scrollTo(0, 1200)
      await click(page.locator('.sf-pdp__info .sf-claim', { hasText: 'Third-party tested' }), 400)
      const title = page.locator('.sf-content__title', { hasText: 'Quality and testing' })
      await title.waitFor()
      await caption('Shopper', 'The Quality and testing page opens at Third-party tested')
      // The page glides down to the badge's heading by itself; point at it once it rests.
      await settled()
      await pointBeside(page.locator('#third-party-tested'))
      await pause(2600)
      // Then up to the page's own title, so it reads as that page and not the end of another.
      await scrollTo(0, 1200)
      await pointBeside(title)
      await pause(1500)
    }],

    ['Subscribe and save', async () => {
      await caption('Shopper', 'From the menu: Subscription, the products sold on a plan')
      await scrollTo(0, 900)
      await click(nav('Subscription'), 400)
      await page.locator('.sf-subsave').waitFor()
      await pause(1200)
      await caption('Shopper', 'Subscribe and save: what each plan saves')
      await moveTo(page.locator('.sf-subsave__plan').first())
      await pause(1000)
      await moveTo(page.locator('.sf-subsave__plan').last())
      await pause(1600)
      await caption('Shopper', 'How it works in three steps, and when a shopper can cancel')
      await moveTo(page.locator('.sf-subsave__steps li').last())
      await pause(2600)
    }],

    ['The store chat', async () => {
      await caption('Shopper', 'The store’s chat answers questions about a product')
      await click(page.locator('.sf-chat__launcher'), 900)
      await type(page.locator('.sf-chat__field'), 'What’s in Unwind and how do I take it?', 300)
      await click(page.locator('.sf-chat__send'), 300)
      const answer = page.locator('.sf-chat__msg--bot .sf-chat__bubble', { hasText: 'One serving of Unwind' })
      await answer.waitFor()
      // The suggestion chips leave once the answer is in, and the answer moves up: point once it rests.
      await settled(answer)
      await pause(400)
      await caption('Shopper', 'It answers from Unwind’s product page: what is in it and how to take it')
      await moveTo(answer)
      await pause(4200)
    }],

    ['Close', async () => {
      await card('Where to find it', 'Sales channels › Vitaheal (demo) › View store', 'Maropost prototype')
      await pause(3000)
    }],
  ]
}
