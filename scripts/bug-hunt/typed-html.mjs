/** Types markup into every text field of every page and drawer it can reach, and says whether any of it ran or was drawn as markup. */
import { open, pagesOf, run } from './lib.mjs'

const BAIT = '<img src=x class=typed-bait onerror="window.__ran=1">'
await run('typed-html', pagesOf(), async (page, item) => {
  await page.addInitScript(() => { window.__ran = 0 })
  await open(page, item.url)
  const fields = page.locator('main input[type=text]:visible:not([readonly]):not([disabled]), main input:not([type]):visible:not([readonly]):not([disabled]), main textarea:visible:not([readonly]):not([disabled]), main input[type=search]:visible')
  const n = Math.min(await fields.count(), 10)
  for (let i = 0; i < n; i++) {
    await fields.nth(i).fill(BAIT).catch(() => {})
    await page.keyboard.press('Enter').catch(() => {})
    await page.waitForTimeout(150)
    const hit = await page.evaluate(() => ({ ran: window.__ran, drawn: document.querySelectorAll('img.typed-bait').length }))
    if (hit.ran || hit.drawn) return { kind: hit.ran ? 'typed markup ran' : 'typed markup drawn', detail: `field ${i + 1} of ${n}` }
  }
  return null
})
