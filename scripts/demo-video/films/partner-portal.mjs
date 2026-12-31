/**
 * The partner portal in about a minute and a half, narrated: a partner's Home, what a tier is worth, its apps and its
 * referral link; the app store and the agency directory as a merchant sees them; Maropost's side; and today's portal in
 * the new design. `npm run demo:film -- --film=partner-portal` (after `npm run build`; the voice needs GEMINI_API_KEY,
 * `--silent` films it without).
 */
const FAST = process.argv.includes('--fast')

/** What the film says, in order. A line's number here is its number for `--revoice`. */
export const narration = {
  intro: 'This is the future Maropost partner portal. One place for everyone who builds on Maropost, or brings it customers.',
  home: 'Partners land on a page that tells them what they earned, and what to do next.',
  tier: 'Every tier is worth something. An agency starts at five percent, and climbs to twenty, for as long as its customers stay.',
  next: 'And one sentence says exactly what is missing for the next tier.',
  apps: 'App makers follow every app, from a first draft to the stores that use it, and answer their reviews.',
  link: 'Agencies share one link. Whoever signs up through it counts as theirs.',
  store: 'Merchants get an app store, with plans, reviews, and one bill from Maropost.',
  agencies: 'To find an agency, they just say what they need.',
  admin: 'On the other side, Maropost sees everything that is waiting, and what is late.',
  review: 'An agent checks every app. A person only tests what touches store data.',
  raise: 'And when a partner has earned the next tier, one click raises it.',
  today: 'Today’s portal is here too, redrawn in the new design.',
  close: 'Take a look around. You don’t need a login.',
}

export default function scenes({ page, ORIGIN, WIDTH, HEIGHT, pause, say, said, card, click, moveTo, startFilming }) {
  const L = narration
  const shown = (target) => target.filter({ visible: true }).first()
  const button = (name) => shown(page.getByRole('button', { name }))
  const link = (name) => shown(page.getByRole('link', { name }))
  const title = (name) => page.getByRole('heading', { level: 1, name }).waitFor()
  const rest = (x = WIDTH - 40, y = HEIGHT * 0.6) => page.mouse.move(x, y, { steps: FAST ? 2 : 20 })
  /** Lets the line end and its caption fade, so that it never sits over the next page. */
  async function turn() {
    await said(250)
    await page.evaluate(() => {
      document.getElementById('dv-caption')?.classList.remove('is-on')
      document.documentElement.classList.remove('dv-captioned')
      // Only its last button closes a message: the one before it can be Undo.
      document.querySelectorAll('.mp-toast').forEach((message) => [...message.querySelectorAll('button')].at(-1)?.click())
    })
    await page.waitForTimeout(FAST ? 60 : 300)
  }
  /** To another side of the portal, through the icon in the top bar. */
  async function side(name, heading) {
    await turn()
    await click(button('Go to another part of the partner portal'), 350)
    await click(shown(page.getByRole('navigation', { name: 'Parts of the partner portal' }).getByRole('link', { name })), 100)
    await title(heading)
    await pause(300)
  }
  /** Scrolls the window until the element is `from` the top. */
  async function show(target, from = 130, after = 500) {
    const top = await target.evaluate((el) => el.getBoundingClientRect().top)
    await page.evaluate((by) => window.scrollBy({ top: by, behavior: 'smooth' }), top - from)
    await pause(700 + after)
  }

  return [
    ['Title', async () => {
      await page.goto(`${ORIGIN}/partners`)
      await title('Home')
      await page.waitForLoadState('networkidle')
      await card('The Maropost partner portal', 'For app makers, agencies and advisors, and the merchants who need them', 'Prototype · December 2026')
      await startFilming()
      await say('Partner', L.intro, { caption: false })
      await said(300)
    }],

    ['Home', async () => {
      await say('Partner', L.home, { caption: 'What they earned, and what to do next' })
      await pause(900)
      await moveTo(shown(page.getByText('Next payout', { exact: true })))
      await pause(700)
      await moveTo(shown(page.getByText('Fitline Sizes needs changes')))
      await pause(400)
    }],

    ['Your tier', async () => {
      await turn()
      await click(link(/^Tier: Premier/), 100)
      await title('Your tier')
      await say('Partner', L.tier, { caption: 'Commission grows with the tier: 5%, 10%, then 20%' })
      await pause(500)
      await show(shown(page.getByText('All four tiers')), 90, 300)
      await moveTo(shown(page.getByRole('row', { name: /^Commission on customers/ })))
      await said()
      await say('Partner', L.next, { caption: 'What is missing for the next tier, in one sentence' })
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
      await pause(700)
      await moveTo(shown(page.getByText('For Platinum you still need to answer 2 low reviews.')))
      await pause(300)
    }],

    ['Apps', async () => {
      await turn()
      await click(link('My apps'), 100)
      await title('My apps')
      await say('Partner', L.apps, { caption: 'Every app, from a first draft to its reviews' })
      await pause(1700)
      await click(shown(page.getByRole('link', { name: 'Slotwise Delivery' }).or(page.getByRole('button', { name: 'Slotwise Delivery' }))), 100)
      await title('Slotwise Delivery')
      await rest()
      await pause(700)
      await page.evaluate(() => window.scrollTo({ top: 260, behavior: 'smooth' }))
      await pause(900)
    }],

    ['Referral link', async () => {
      await turn()
      await click(link('Referrals'), 100)
      await title('Referrals')
      // The film runs on this Mac: the link reads as it does on the site.
      await page.evaluate((host) => {
        const walk = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT)
        while (walk.nextNode()) if (walk.currentNode.data.includes(host)) walk.currentNode.data = walk.currentNode.data.replace(host, 'future.maropost.com')
      }, new URL(ORIGIN).host)
      await say('Partner', L.link, { caption: 'One link: whoever signs up through it counts as theirs' })
      await pause(700)
      await moveTo(button('Copy'))
      await pause(1300)
    }],

    ['App store', async () => {
      await side(/^App store/, 'Apps for your store')
      await say('Merchant', L.store, { caption: 'An app store, on one Maropost bill' })
      await rest()
      await pause(1100)
      await click(shown(page.getByRole('link', { name: /Slotwise Delivery/ })), 100)
      await title('Slotwise Delivery')
      await pause(900)
      await moveTo(shown(page.getByText('Growth', { exact: true })))
      await pause(300)
    }],

    ['Agency directory', async () => {
      await turn()
      await click(link('Agencies'), 100)
      await title('Find an agency')
      await say('Merchant', L.agencies, { caption: 'Say what you need, and the right agencies come first' })
      const search = page.getByLabel('Search agencies')
      await click(search, 100)
      await search.pressSequentially('a redesign for a fashion shop in Canada', { delay: FAST ? 0 : 45 })
      await page.getByText(/^Looking for/).first().waitFor()
      await pause(1500)
    }],

    ['Maropost', async () => {
      await side(/^Partner admin/, 'Overview')
      await say('Maropost', L.admin, { caption: 'What is waiting, and what is late' })
      await pause(700)
      await moveTo(link(/^Companies that applied/))
      await pause(700)
      await moveTo(link(/^Apps to review/))
      await pause(500)
    }],

    ['App review', async () => {
      await turn()
      await click(link(/^Apps to review/), 100)
      await title('Apps')
      await say('Maropost', L.review, { caption: 'An agent checks every app, a person tests the rest' })
      await pause(900)
      await click(link(/^Palette Swatches/), 100)
      await title('Palette Swatches')
      await rest()
      await pause(1700)
    }],

    ['A tier is earned', async () => {
      await turn()
      await click(link(/^Partners/), 100)
      await title('Partners')
      await say('Maropost', L.raise, { caption: 'One click raises a partner that has earned it' })
      await pause(500)
      await click(button('Raise to Plus'), 1300)
    }],

    ['Today’s portal', async () => {
      await side(/^Today’s portal/, 'Home')
      await say('Partner', L.today, { caption: 'Today’s portal, in the new design' })
      await rest()
      await pause(1500)
    }],

    ['Close', async () => {
      await turn()
      await card('Take a look around', 'future.maropost.com/partners', 'Prototype · no login needed')
      await say('Partner', L.close, { caption: false })
      await said(1200)
      await pause(700)
    }],
  ]
}
