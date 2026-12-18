#!/usr/bin/env node
/**
 * Screenshots of the replica of the current live app, and the before/after sheet.
 *
 *   npm run current:shots                         serve dist/ (run `npx vite build` first), shoot every screen
 *   npm run current:shots -- --base=http://localhost:5173   shoot a running dev server instead
 *   npm run current:shots -- --only=all-contacts,sales-orders   (a slug also takes its sub-pages: `x--new`)
 *
 * A screen is a `page.vue` under `src/current/pages/`. Its folder may hold `shots.json`, a list of
 * shots: `[{ "slug": "all-contacts", "path": "/current/accounts/2002172/contacts",
 *            "states": { "import-dialog": ["button:has-text('Import')"] } }]`. A state is the
 * Playwright selectors clicked in order, from a fresh load; a step written `dblclick:<selector>`
 * double-clicks, and `fill:<selector>::<text>` types into a field. Without the file, a screen with no
 * parameter in its path is shot once, named after its path.
 *
 * Writes `output/current-app/after/<slug>.png` and `<slug>--<state>.png`, then
 * `output/current-app/index.html`: each captured screen's live screenshots (`before/`, saved by the
 * capture agents) beside the replica's. Exits non-zero when a page logs an error or a Vue warning,
 * throws, or shows nothing. The folder is git-ignored: the live screenshots show UAT data.
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchPage, settle } from './qa-lib.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const OUT = path.join(root, 'output/current-app')
const PAGES = path.join(root, 'src/current/pages')
const SPECS = path.join(root, 'docs/current-app/specs')
const ACCOUNT = '2002172'
// The live screenshots are 1528 × 784 (a 1728-wide window, scaled); the replica is shot at the same size.
const VIEWPORT = { width: 1528, height: 784 }

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=')
const only = arg('only')?.split(',').filter(Boolean)

// ── The screens ─────────────────────────────────────────────────────────────
function pageFiles(dir) {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return pageFiles(full)
    return entry.name === 'page.vue' ? [full] : []
  })
}

/** The folder's live path, as src/current/routes.ts reads it; null when it has a parameter. */
function pathOf(folder) {
  const parts = path.relative(PAGES, folder).split(path.sep).filter(Boolean)
  if (parts.some((p) => p.startsWith('['))) return null
  if (['accounts', 'commerce', 'service'].includes(parts[0])) parts.splice(1, 0, ACCOUNT)
  return `/current/${parts.join('/')}`
}

const shots = pageFiles(PAGES).flatMap((file) => {
  const folder = path.dirname(file)
  const listed = path.join(folder, 'shots.json')
  if (fs.existsSync(listed)) return JSON.parse(fs.readFileSync(listed, 'utf8'))
  const route = pathOf(folder)
  return route ? [{ slug: route.replace(/^\/current\//, '').replace(new RegExp(`/${ACCOUNT}`), '').replace(/\//g, '-'), path: route }] : []
}).filter((shot) => !only || only.some((slug) => shot.slug === slug || shot.slug.startsWith(`${slug}--`)))

// ── Serving ─────────────────────────────────────────────────────────────────
let base = arg('base')
let server
if (!base) {
  const DIST = path.join(root, 'dist')
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error('No dist/ build: run `npx vite build` first, or pass --base=<dev server>.')
    process.exit(1)
  }
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff' }
  server = http.createServer((req, res) => {
    const wanted = path.join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname))
    const file = wanted.startsWith(DIST) && fs.existsSync(wanted) && fs.statSync(wanted).isFile() ? wanted : path.join(DIST, 'index.html')
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
    fs.createReadStream(file).pipe(res)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${server.address().port}`
}

// ── Shooting ────────────────────────────────────────────────────────────────
fs.mkdirSync(path.join(OUT, 'after'), { recursive: true })
const { browser, page } = await launchPage()
await page.setViewportSize(VIEWPORT)
const problems = []
let current = ''
page.on('console', (msg) => {
  if (msg.type() === 'error' || (msg.type() === 'warning' && /\[Vue warn\]/.test(msg.text()))) problems.push(`${current}: ${msg.text().split('\n')[0]}`)
})
page.on('pageerror', (error) => problems.push(`${current}: ${error.message}`))

async function open(shot) {
  await page.goto(base + shot.path, { waitUntil: 'networkidle' })
  await page.locator('#main-content h1').first().waitFor({ timeout: 8000 }).catch(() => problems.push(`${current}: no page heading`))
  await settle(page)
}

for (const shot of shots) {
  current = shot.slug
  await open(shot)
  await page.screenshot({ path: path.join(OUT, 'after', `${shot.slug}.png`) })
  for (const [state, steps] of Object.entries(shot.states ?? {})) {
    current = `${shot.slug}--${state}`
    await open(shot)
    for (const step of steps) {
      const [, verb = 'click', rest] = step.match(/^(?:(dblclick|fill):)?(.*)$/s) ?? []
      const [selector, value = ''] = verb === 'fill' ? rest.split('::') : [rest]
      const target = page.locator(selector).first()
      const done = verb === 'fill' ? target.fill(value, { timeout: 4000 }) : target[verb]({ timeout: 4000 })
      await done.catch(() => problems.push(`${current}: could not ${verb} ${selector}`))
      await page.waitForTimeout(500)
    }
    await page.mouse.move(0, 0)
    await page.screenshot({ path: path.join(OUT, 'after', `${shot.slug}--${state}.png`) })
  }
  console.log(`  ✓ ${shot.slug}${shot.states ? ` (+${Object.keys(shot.states).length})` : ''}`)
}
await browser.close()
server?.close()

// ── The sheet ───────────────────────────────────────────────────────────────
const shotsOf = (dir, slug) =>
  fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f === `${slug}.${f.split('.').pop()}` || f.startsWith(`${slug}--`)).sort() : []
const slugs = fs.readdirSync(SPECS).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, ''))
const titleOf = (slug) => fs.readFileSync(path.join(SPECS, `${slug}.md`), 'utf8').match(/^# (.+)$/m)?.[1] ?? slug
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const column = (dir, files) =>
  files.length ? files.map((f) => `<figure><img loading="lazy" src="${dir}/${f}"><figcaption>${esc(f)}</figcaption></figure>`).join('') : '<p class="none">Not rebuilt yet</p>'
const built = slugs.filter((s) => shotsOf(path.join(OUT, 'after'), s).length).length
const sections = slugs.map((slug) => `
  <section id="${slug}">
    <h2>${esc(titleOf(slug))} <small>${slug} · docs/current-app/specs/${slug}.md</small></h2>
    <div class="pair"><div><h3>Live (UAT)</h3>${column('before', shotsOf(path.join(OUT, 'before'), slug))}</div>
    <div><h3>Replica (/current)</h3>${column('after', shotsOf(path.join(OUT, 'after'), slug))}</div></div>
  </section>`).join('')
fs.writeFileSync(path.join(OUT, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Current app — before and after</title>
<style>body{font:14px Inter,system-ui,sans-serif;margin:32px;color:#1a1814;background:#f4f6fa}h1{margin:0 0 4px}
nav{columns:4;margin:16px 0 32px}nav a{display:block;color:#0071a8}section{background:#fff;border-radius:16px;padding:20px;margin:0 0 24px}
h2 small{font-weight:400;color:#6b7280;font-size:12px;margin-left:8px}h3{font-size:12px;text-transform:uppercase;color:#6b7280}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:20px}figure{margin:0 0 16px}img{width:100%;border:1px solid #e5e7eb;border-radius:8px}
figcaption{font-size:11px;color:#6b7280}.none{color:#6b7280;font-style:italic}</style>
<h1>The current app in the new design system</h1><p>${built} of ${slugs.length} captured screens rebuilt. Live screenshots: uat.maropost.com, account ${ACCOUNT}, 15 Dec 2026.</p>
<nav>${slugs.map((s) => `<a href="#${s}">${esc(titleOf(s))}</a>`).join('')}</nav>${sections}`)
console.log(`\n${shots.length} screens shot · sheet: output/current-app/index.html`)

if (problems.length) {
  console.error('\nProblems:\n' + [...new Set(problems)].map((p) => `  ✗ ${p}`).join('\n'))
  process.exit(1)
}
