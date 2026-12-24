/** Clicks every button and menu item on every page and lists the ones after which nothing at all happened, or that only answer that they are not built. */
import { open, pagesOf, run } from './lib.mjs'

/** Never clicked: they leave the app, hand work to a real service or end the session. */
const SKIP = /sign out|log ?out|call |mailto/i

await run('dead-buttons', pagesOf(), async (page, item) => {
  await page.addInitScript(() => {
    window.__acts = 0
    const note = () => { window.__acts++ }
    for (const [owner, key] of [[window, 'open'], [window, 'print'], [Element.prototype, 'requestFullscreen'], [HTMLInputElement.prototype, 'click'], [HTMLElement.prototype, 'scrollIntoView']]) {
      const real = owner[key]
      owner[key] = function (...args) { note(); return key === 'scrollIntoView' || (key === 'click' && this.type !== 'file') ? real?.apply(this, args) : (key === 'requestFullscreen' ? Promise.resolve() : null) }
    }
    if (navigator.clipboard) navigator.clipboard.writeText = () => { note(); return Promise.resolve() }
    const anchor = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function () { note(); if (!this.download) anchor.call(this) }
    document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href]'); if (a && /^(https?:|mailto:|tel:)/.test(a.getAttribute('href')) ) { note(); e.preventDefault() } }, true)
  })
  await open(page, item.url)
  /** The page's own controls, each with a name and its place among those with the same name. */
  const list = () => page.evaluate((skip) => {
    const seen = {}
    const rows = {}
    const root = document.querySelector('main') ?? document.body
    return [...root.querySelectorAll('button, [role=button], [role=menuitem], a:not([href])')].map((el) => {
      const box = el.getBoundingClientRect()
      const name = (el.getAttribute('aria-label') || el.innerText || el.title || el.className || '').toString().trim().replace(/\s+/g, ' ').slice(0, 60)
      const nth = seen[name] = (seen[name] ?? -1) + 1
      // The same button on every row or card is one button: two are enough.
      const shape = `${name.replace(/ (for|of|on) .*/i, '').replace(/\d+/g, '#')}|${el.closest('tbody, ul, [class*=grid]') ? 'row' : nth}`
      rows[shape] = (rows[shape] ?? 0) + 1
      const off = el.disabled || el.getAttribute('aria-disabled') === 'true' || el.closest('[inert]') || !box.width || !box.height || el.type === 'submit' && el.form && !el.form.checkValidity()
      return { name, nth, use: !off && rows[shape] <= 2 && !new RegExp(skip, 'i').test(name) && getComputedStyle(el).visibility !== 'hidden' }
    }).filter((x) => x.use)
  }, SKIP.source)

  const controls = await list()
  const dead = []
  const start = page.url()
  for (const control of controls.slice(0, 60)) {
    const act = await page.evaluate(async ({ name, nth }) => {
      const root = document.querySelector('main') ?? document.body
      const el = [...root.querySelectorAll('button, [role=button], [role=menuitem], a:not([href])')].filter((e) => (e.getAttribute('aria-label') || e.innerText || e.title || e.className || '').toString().trim().replace(/\s+/g, ' ').slice(0, 60) === name)[nth]
      if (!el) return { missing: true }
      // Already chosen (a tab, a segment, a pressed option): clicking it again rightly does nothing.
      const chosen = ['aria-selected', 'aria-pressed', 'aria-checked', 'aria-current'].some((a) => !['false', null].includes(el.getAttribute(a))) || /--active|--selected|is-active/.test(el.className)
      el.scrollIntoView({ block: 'center' })
      await new Promise((r) => setTimeout(r, 30))
      let changes = 0
      const what = new MutationObserver((all) => {
        for (const m of all) {
          const t = m.target.nodeType === 1 ? m.target : m.target.parentElement
          if (t?.closest?.('.v-ripple__container, .dv-orbit-orb') || /ripple/.test([...m.addedNodes, ...m.removedNodes].map((n) => n.className ?? '').join(' '))) continue
          if (m.type === 'attributes' && ['data-focus-visible', 'tabindex'].includes(m.attributeName)) continue
          if (m.type === 'attributes' && m.attributeName === 'class' && t === el) continue
          changes++
        }
      })
      what.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true })
      const acts = window.__acts, url = location.href, focus = document.activeElement
      const fields = () => [...document.querySelectorAll('input, textarea, select')].map((f) => f.type === 'checkbox' || f.type === 'radio' ? f.checked : f.value).join('|')
      const was = fields()
      el.click()
      await new Promise((r) => setTimeout(r, 350))
      what.disconnect()
      const said = [...document.querySelectorAll('.mp-toast__card')].map((t) => t.innerText).join(' ').replace(/\s+/g, ' ')
      const other = document.activeElement !== focus && document.activeElement !== el && document.activeElement !== document.body
      return { chosen, changes, says: /not available|coming soon|mock|prototype|not built|in the real/i.test(said) ? said.slice(0, 100) : '', did: window.__acts > acts || location.href !== url || other || fields() !== was }
    }, control).catch(() => ({ did: true, reload: true }))
    if (act.missing) continue
    if (act.says) dead.push({ kind: 'only says it is not built', detail: `${control.name}: “${act.says}”` })
    if (!act.did && !act.changes && !act.chosen) dead.push(control.name + (control.nth ? ` (${control.nth + 1})` : ''))
    // Back to the page as it was, whatever the click did.
    if (act.did || act.changes || act.reload) { if (page.url() !== start || act.changes > 2 || act.reload) await open(page, item.url).catch(() => {}) }
  }
  return dead.map((one) => (typeof one === 'string' ? { kind: 'nothing happens', detail: one } : one))
})
