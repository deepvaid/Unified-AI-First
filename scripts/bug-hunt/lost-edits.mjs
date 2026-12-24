/** Types into the first field of every page that edits something, leaves by a menu link, and says whether the app asked. */
import { A, open, pagesOf, pathOf, push, run } from './lib.mjs'

const EDITS = /Create|Edit|New|Builder|Wizard|Editor|Designer|Settings|Defaults|General|Profile|Setup|Compliance|Policy|Design/
const items = pagesOf({ storefronts: [] }).filter((p) => EDITS.test(p.name) && !/Chooser|WhatsNew|Signup/.test(p.name))
await run('lost-edits', items, async (page, item) => {
  await open(page, item.url)
  const at = pathOf(page)
  const fields = page.locator('main input[type=text]:visible:not([readonly]):not([disabled]):not([role=combobox]):not([placeholder*=earch]), main input:not([type]):visible:not([readonly]):not([disabled]):not([placeholder*=earch]), main textarea:visible:not([readonly]):not([disabled])')
  if (!await fields.count()) {
    // A page of switches: it matters only where a Save button says the change is not kept yet.
    const save = page.locator('main button:visible').filter({ hasText: /^\s*(save|update|apply)\b/i })
    const toggle = page.locator('main input[type=checkbox]:not([disabled])').first()
    if (!await save.count() || !await toggle.count()) return null
    await toggle.click({ force: true }).catch(() => {})
    await page.waitForTimeout(250)
    await push(page, `${A}/tags`)
    await page.waitForTimeout(700)
    const asked = await page.locator('.v-overlay--active').filter({ hasText: /discard|unsaved|leave|lose/i }).count()
    return asked || pathOf(page) === at ? null : { kind: 'edit lost without asking', detail: 'a switch, on a page with a Save button' }
  }
  const field = fields.first()
  const label = await field.evaluate((el) => el.getAttribute('aria-label') || document.querySelector(`label[for="${el.id}"]`)?.textContent || el.placeholder || 'field')
  await field.fill('Edited by the check')
  await field.blur()
  await page.waitForTimeout(250)
  await push(page, `${A}/tags`)
  await page.waitForTimeout(700)
  const asked = await page.evaluate(() => [...document.querySelectorAll('.v-overlay--active [role=dialog], .v-overlay--active .v-card')].some((d) => /discard|unsaved|leave|lose/i.test(d.innerText)))
  if (asked) return null
  if (pathOf(page) === at) return { kind: 'stayed without asking', detail: label.trim() }
  // Autosave is an answer too: is the edit there on the way back?
  await push(page, item.url)
  await page.waitForTimeout(1200)
  const kept = await page.evaluate(() => [...document.querySelectorAll('main input, main textarea')].some((f) => f.value === 'Edited by the check'))
  return kept ? { kind: 'kept (saves itself)', detail: label.trim() } : { kind: 'edit lost without asking', detail: label.trim() }
})
