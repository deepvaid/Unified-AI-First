/**
 * Measures every text on every page against the colours painted behind it (WCAG 1.4.3: 4.5, or 3 for large text).
 * Axe cannot: the page frame's dots and the layers over it leave it undecided on nearly every text.
 * `--theme=dark`; `--control` plants a pale line on each page, which the check must find.
 */
import { arg, open, pagesOf, run } from './lib.mjs'

const theme = arg('theme', 'light')
await run(`contrast-${theme}`, pagesOf(), async (page, item) => {
  await open(page, item.url)
  if (process.argv.includes('--control')) await page.evaluate(() => { const p = document.createElement('p'); p.textContent = 'Pale control line'; p.style.color = '#808080'; p.style.opacity = '0.4'; (document.querySelector('main') ?? document.body).prepend(p) })
  await page.waitForTimeout(300)
  const bad = await page.evaluate(() => {
    const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const cache = new Map()
    /** Any CSS colour as [r, g, b, alpha]. */
    const rgba = (css) => {
      if (!cache.has(css)) {
        canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = css; canvas.fillRect(0, 0, 1, 1)
        const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data
        cache.set(css, [r, g, b, a / 255])
      }
      return cache.get(css)
    }
    const over = (top, under) => top.slice(0, 3).map((c, i) => c * top[3] + under[i] * (1 - top[3]))
    const light = (rgb) => { const [r, g, b] = rgb.map((c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
    const out = new Map()
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (walk.nextNode()) {
      const text = walk.currentNode.textContent.trim(), el = walk.currentNode.parentElement
      if (!text || !el || /SCRIPT|STYLE|NOSCRIPT|OPTION/.test(el.tagName) || el.closest('[aria-hidden=true], [inert], :disabled, [aria-disabled=true], .v-list-item--disabled, svg')) continue
      const box = el.getBoundingClientRect(), style = getComputedStyle(el)
      if (!box.width || !box.height || style.visibility === 'hidden' || box.width <= 1 || style.webkitTextFillColor === 'rgba(0, 0, 0, 0)') continue
      const layers = []
      let faded = 1, unknown = false
      for (let up = el; up; up = up.parentElement) {
        const s = getComputedStyle(up)
        faded *= Number(s.opacity)
        // A picture or a gradient behind the text: not a single colour, so not measured.
        if (s.backgroundImage !== 'none' && !layers.some((l) => l[3] === 1)) { unknown = true; break }
        const bg = rgba(s.backgroundColor)
        if (bg[3]) layers.push(bg)
        if (bg[3] === 1 || s.position === 'fixed') break
      }
      if (unknown || faded === 0) continue
      const page = rgba(getComputedStyle(document.querySelector('.v-application') ?? document.body).backgroundColor)
      const behind = layers.reverse().reduce((under, layer) => over(layer, under), page[3] ? page.slice(0, 3) : [255, 255, 255])
      const ink = rgba(style.color)
      const shown = over([...ink.slice(0, 3), ink[3] * faded], behind)
      const [a, b] = [light(shown), light(behind)].sort((x, y) => y - x)
      const ratio = (a + 0.05) / (b + 0.05), size = parseFloat(style.fontSize)
      const need = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5
      if (ratio >= need - 0.05) continue
      const key = `${el.tagName.toLowerCase()}.${String(el.className).split(' ').filter((c) => c && !/^(d-|m[a-z]?-|p[a-z]?-|v-theme|text-(body|caption))/.test(c)).slice(0, 2).join('.')}`
      if (!out.has(key)) out.set(key, { key, ratio: Math.round(ratio * 100) / 100, text: text.slice(0, 40), count: 0, colours: `${style.color} on rgb(${behind.map(Math.round).join(' ')})${faded < 1 ? ` at ${faded.toFixed(2)} opacity` : ''}` })
      out.get(key).count++
    }
    return [...out.values()]
  })
  return bad.map((b) => ({ kind: 'low contrast', detail: `${b.ratio} “${b.text}” ×${b.count}`, first: b.key, why: b.colours }))
}, { theme })
