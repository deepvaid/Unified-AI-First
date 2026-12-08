/**
 * What's new in the prototype: the theme library's industry tabs, and the What's new page.
 * About 45 seconds. `npm run demo:film -- --film=themes` (after `npm run build`).
 */
export default function scenes({ page, ORIGIN, ACCOUNT, WIDTH, HEIGHT, pause, caption, card, click, moveTo, go, startFilming }) {
  const THEMES = `/accounts/${ACCOUNT}/sales_channels/vitaheal-demo/themes`
  const tab = (name) => page.getByRole('tab', { name: new RegExp(`^${name}`) })
  /** Glides the pointer to just after an element's words, so it does not cover them; returns where it rests. */
  const pointBeside = async (target) => {
    const at = await target.evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      const box = range.getBoundingClientRect()
      return { x: box.right + 12, y: box.top + box.height / 2 }
    })
    await page.mouse.move(at.x, at.y, { steps: 30 })
    return at
  }

  return [
    ['Title', async () => {
      await page.goto(`${ORIGIN}${THEMES}`)
      await page.waitForLoadState('networkidle')
      await card('What’s new in the prototype', 'Themes filed by industry, and one page that lists every change', 'Maropost prototype')
      await startFilming()
      await pause(3000)
    }],

    ['The Themes page', async () => {
      await caption('Merchant', 'A store’s Themes page: the current theme, then the library')
      await page.mouse.move(WIDTH / 2, HEIGHT / 2)
      await pause(2200)
      // The store editor scrolls its content pane, not the window.
      await page.getByRole('tablist', { name: 'Filter themes by industry' }).evaluate((tabs) => tabs.closest('.v-card').scrollIntoView({ behavior: 'smooth', block: 'start' }))
      await pause(2000)
    }],

    ['Themes by industry', async () => {
      await caption('Merchant', 'Tabs file the library by industry')
      await moveTo(tab('All'))
      await pause(1000)
      // Each caption changes as its tab is pressed, so the old one never sits over the new tab.
      await click(tab('Food and drink'), 0)
      await caption('Merchant', 'Food and drink: Hallonvik, a candy wholesaler')
      await pause(2500)
      await click(tab('Health and wellness'), 0)
      await caption('Merchant', 'Health and wellness: Vitaheal, the theme this store runs')
      await pause(2500)
      await click(tab('All'), 0)
      await caption('Merchant', 'All shows the six themes again')
      await pause(2100)
    }],

    ['What’s new', async () => {
      // Straight to the page: the open user menu shows the demo profile's name and email.
      await caption('Merchant', 'What’s new: user menu › What’s new')
      await moveTo(page.getByRole('button', { name: 'Open user menu' }))
      await pause(1400)
      await go(`/accounts/${ACCOUNT}/whats-new`, 300)
      await page.getByRole('heading', { name: 'What\'s new' }).waitFor()
      await caption('Merchant', 'Every change to the prototype, newest first, with its date')
      await page.mouse.move(WIDTH - 60, HEIGHT / 2, { steps: 20 })
      await pause(2200)
      // The theme library's note to near the top: the film ends where it began, on that page.
      const note = page.getByRole('link', { name: /The theme library can be filtered by industry/ })
      await note.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 125, behavior: 'smooth' }))
      await pause(1500)
      await caption('Merchant', 'Each note opens the page where its change shows')
      const at = await pointBeside(note.getByText('The theme library can be filtered by industry', { exact: true }))
      await pause(1600)
      // The whole row is the link: press it where the pointer rests, beside the title.
      await page.mouse.down()
      await page.mouse.up()
      await page.waitForURL(/\/themes$/)
      await page.getByRole('tablist', { name: 'Filter themes by industry' }).waitFor()
      await page.mouse.move(at.x + 200, at.y + 120, { steps: 20 })
      await pause(2600)
    }],

    ['Close', async () => {
      await card('Where to find them', 'A store’s Themes page, and the user menu › What’s new', 'Maropost prototype')
      await pause(3000)
    }],
  ]
}
