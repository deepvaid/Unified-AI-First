/** Opens every page in New York and in Kolkata time and lists the dates (printed without a time) that differ. Run it while both have the same day. */
import { open, pagesOf, run } from './lib.mjs'

const day = (zone) => new Date().toLocaleDateString('en-CA', { timeZone: zone })
if (day('America/New_York') !== day('Asia/Kolkata')) throw new Error('New York and Kolkata are on different days now: every "today" would differ. Run it between 10:30 and 23:59 Kolkata time.')
const DATE = /\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)[a-z]*\.?,? \d{1,2}(?:, \d{4})?|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g
const lines = (page) => page.evaluate(() => (document.querySelector('main') ?? document.body).innerText.split(/[\n\t]/).map((l) => l.trim()).filter(Boolean))
await run('dates', pagesOf({ storefronts: ['vitaheal-demo'] }), async (page, item) => {
  await open(page, item.url)
  const here = await lines(page)
  const context = await page.context().browser().newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'Asia/Kolkata', reducedMotion: 'reduce' })
  try {
    const other = await context.newPage()
    await open(other, item.url)
    const there = await lines(other)
    const found = []
    for (let i = 0; i < Math.min(here.length, there.length); i++) {
      // A line with a clock time is meant to follow the viewer's own time.
      if (here[i] === there[i] || /\d{1,2}:\d{2}/.test(here[i])) continue
      const a = here[i].match(DATE)?.join(' '), b = there[i].match(DATE)?.join(' ')
      if (a && b && a !== b) found.push(`${a} / ${b}`)
    }
    return found.length ? { kind: 'a different day in New York', detail: `${found.length} on the page, first: ${found[0]}` } : null
  } finally { await context.close() }
}, { timezoneId: 'America/New_York' })
