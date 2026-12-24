/** Runs axe on every page, in the theme given (`--theme=dark`), and lists each broken rule once per page. Contrast is contrast.mjs: axe cannot judge it here. */
import path from 'node:path'
import { ROOT, arg, open, pagesOf, run } from './lib.mjs'

const theme = arg('theme', 'light')
await run(`axe-${theme}`, pagesOf(), async (page, item) => {
  await open(page, item.url)
  await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' })
  await page.addScriptTag({ path: path.join(ROOT, 'node_modules/axe-core/axe.min.js') })
  const broken = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'], resultTypes: ['violations'] }).then((r) => r.violations.map((v) => ({ rule: v.id, impact: v.impact, count: v.nodes.length, first: v.nodes[0].target.join(' ').slice(0, 160), html: v.nodes[0].html.slice(0, 160), why: (v.nodes[0].any[0]?.message ?? '').slice(0, 220) }))))
  return broken.map((b) => ({ kind: b.rule, detail: `${b.impact} ×${b.count}`, first: b.first, html: b.html, why: b.why }))
}, { theme })
