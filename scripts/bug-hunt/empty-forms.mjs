/** Opens every drawer and dialog that has fields, empties them, saves, and says whether the app objected. Then tries values that make no sense. */
import { open, pagesOf, run } from './lib.mjs'

const OPENS = /^(new|add|create|pair|invite|edit|schedule|connect|record|adjust|start|import)\b/i
const SAVES = /^(save|create|add|pair|invite|send|apply|submit|update|done|schedule|connect|confirm|start|record|adjust|post)\b/i
const PANEL = '.mp-drawer-wrapper.v-navigation-drawer--active, .v-dialog.v-overlay--active [role=dialog], .v-dialog.v-overlay--active .v-card'
await run('empty-forms', pagesOf({ storefronts: [] }), async (page, item) => {
  await open(page, item.url)
  const names = [...new Set((await page.locator('main button:visible:not([disabled])').allInnerTexts()).map((t) => t.trim().split('\n')[0]).filter((t) => OPENS.test(t)))].slice(0, 6)
  const found = []
  for (const name of names) {
    for (const how of ['empty', 'nonsense']) {
      await open(page, item.url)
      const opener = page.locator('main').getByRole('button', { name, exact: true }).first()
      if (!await opener.count()) break
      await opener.click().catch(() => {})
      await page.waitForTimeout(600)
      const panel = page.locator(PANEL).last()
      if (!await panel.count()) break
      const boxes = panel.locator('input:visible:not([type=checkbox]):not([type=radio]):not([type=file]):not([readonly]):not([disabled]):not([role=combobox]), textarea:visible:not([disabled])')
      const count = await boxes.count()
      if (!count) break
      for (let i = 0; i < Math.min(count, 12); i++) {
        const type = await boxes.nth(i).getAttribute('type')
        const value = how === 'empty' ? '' : type === 'number' ? '-5' : type === 'date' ? '1900-01-01' : type === 'time' ? '00:00' : '   '
        await boxes.nth(i).fill(value).catch(() => {})
      }
      const buttons = panel.locator('button:visible')
      const labels = (await buttons.allInnerTexts()).map((t) => t.trim())
      const at = labels.findLastIndex((t) => SAVES.test(t))
      if (at < 0) break
      if (await buttons.nth(at).isDisabled()) continue
      await buttons.nth(at).click().catch(() => {})
      await page.waitForTimeout(700)
      const closed = await page.locator(PANEL).count() === 0
      const toast = (await page.locator('.mp-toast__card').allInnerTexts()).join(' ').replace(/\s+/g, ' ').slice(0, 90)
      const objected = await page.locator(`${PANEL.split(',')[0]} .v-messages__message, [role=dialog] .v-messages__message, .mp-form-field__message--error, [role=dialog] [role=alert]`).count()
      if (closed && toast) found.push({ kind: `${how} form accepted`, detail: `${name} → ${labels[at]}: “${toast}”` })
      else if (closed) found.push({ kind: `${how} form closed without a word`, detail: `${name} → ${labels[at]}` })
      else if (!objected && !toast) found.push({ kind: `${how} form: Save does nothing and says nothing`, detail: `${name} → ${labels[at]}` })
    }
  }
  return found
})
