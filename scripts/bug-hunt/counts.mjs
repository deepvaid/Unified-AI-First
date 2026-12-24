/** Searches every table for something that is not there: the rows go, the record count should too, and the table should say so. */
import { open, pagesOf, run } from './lib.mjs'

await run('counts', pagesOf({ storefronts: [] }), async (page, item) => {
  await open(page, item.url)
  // The table's own search, not the search of the Settings menu beside it.
  const own = page.locator('main .mp-toolbar-controls input[placeholder]:visible')
  const box = await own.count() ? own.first() : page.locator('main input[placeholder*=earch]:visible').last()
  if (!await box.count() || !await page.locator('main table').count()) return null
  const read = () => page.evaluate(() => {
    const main = document.querySelector('main')
    return { count: main.innerText.match(/([\d,]+) records?\b/i)?.[1] ?? null, rows: [...main.querySelectorAll('tbody tr')].filter((r) => r.getClientRects().length && !r.querySelector('td[colspan]')).length, text: main.innerText }
  })
  const before = await read()
  if (!before.rows) return null
  await box.fill('zzqqxx')
  await page.waitForTimeout(700)
  const after = await read()
  const found = []
  if (after.rows) found.push({ kind: 'search does not filter', detail: `${before.rows} rows → ${after.rows}` })
  else {
    if (after.count && after.count !== '0') found.push({ kind: 'count ignores the search', detail: `“${after.count} records” over an empty table` })
    if (/No data available/.test(after.text)) found.push({ kind: 'bare “No data available”', detail: '' })
    else if (!/match|no results|nothing|try a different|not found/i.test(after.text)) found.push({ kind: 'empty table does not say the search found nothing', detail: after.text.match(/No [^\n]{3,60}/)?.[0] ?? '' })
  }
  // The first row's own words should find it.
  await box.fill('')
  await page.waitForTimeout(400)
  const word = await page.evaluate(() => [...document.querySelectorAll('main tbody tr')].find((r) => r.getClientRects().length && !r.querySelector('td[colspan]'))?.innerText.split(/[\n\t]/).map((t) => t.trim()).find((t) => /^[A-Za-z#][\w# -]{3,}$/.test(t)))
  if (word) {
    await box.fill(word)
    await page.waitForTimeout(600)
    if (!(await read()).rows) found.push({ kind: 'a visible word finds nothing', detail: `“${word}”` })
  }
  return found
})
