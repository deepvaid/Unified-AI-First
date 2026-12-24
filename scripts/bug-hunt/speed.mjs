/** Times each page: when its content stood still, and the longest the page was blocked while loading and while its first tab, search and filter were used. */
import { open, pagesOf, run } from './lib.mjs'

await run('speed', pagesOf(), async (page, item) => {
  await page.addInitScript(() => { window.__long = []; try { new PerformanceObserver((l) => window.__long.push(...l.getEntries().map((e) => Math.round(e.duration)))).observe({ type: 'longtask', buffered: true }) } catch { /* not supported */ } })
  await open(page, item.url)
  const load = await page.evaluate(() => { const l = window.__long; window.__long = []; return { worst: Math.max(0, ...l), nodes: document.querySelectorAll('*').length } })
  const slow = []
  const time = async (what, act) => { await act().catch(() => {}); await page.waitForTimeout(500); const worst = await page.evaluate(() => { const w = Math.max(0, ...window.__long); window.__long = []; return w }); if (worst > 200) slow.push({ kind: 'an action blocks the page', detail: `${what}: ${worst} ms` }) }
  const tab = page.locator('main [role=tab][aria-selected=false]:visible').first()
  if (await tab.count()) await time('second tab', () => tab.click({ timeout: 1500 }))
  const search = page.locator('main input[placeholder*=earch]:visible').first()
  if (await search.count()) await time('typing in search', () => search.pressSequentially('abc', { timeout: 3000 }))
  const row = page.locator('main thead input[type=checkbox]').first()
  if (await row.count()) await time('select all', () => row.check({ force: true, timeout: 1500 }))
  if (load.worst > 1000) slow.push({ kind: 'loading blocks the page over 1 s', detail: `${load.worst} ms` })
  if (load.nodes > 6000) slow.push({ kind: 'very large page', detail: `${load.nodes} elements` })
  return slow
})
