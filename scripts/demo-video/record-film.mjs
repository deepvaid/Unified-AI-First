/**
 * Records a film of the demo: `npm run demo:film -- --film=themes`. The sales film of
 * the Vitaheal (demo) store is the film `vitaheal-demo` (`npm run demo:video`).
 *
 * It serves the production build in `dist/` (run `npm run build` first), drives the
 * real app in the installed Chrome with a visible pointer, draws the captions and title
 * cards in the page, and turns the recording into `output/demo-video/<name>.mp4` with
 * ffmpeg.
 *
 * The scenes are in `scripts/demo-video/films/<name>.mjs`, which exports
 *
 *   export default function scenes(ctx) {
 *     return [['Title', async () => { ... }], ..., ['Close', async () => { ... }]]
 *   }
 *
 * ctx is { page, ORIGIN, ACCOUNT, WIDTH, HEIGHT, pause, caption, say, said, card, click,
 * type, moveTo, go, scrollTo, text, closeMessages, startFilming }. The first scene opens
 * a page, shows the title card and calls startFilming(); the last shows a closing card.
 * films/themes.mjs is the one to copy.
 *
 * A film can be spoken. It then also exports the lines it says,
 *
 *   export const narration = ['A store’s Themes page.', ...]   (or an object of lines)
 *
 * and they are voiced before the browser opens (scripts/demo-video/narrate.mjs: Da Vinci's
 * voice, needs GEMINI_API_KEY; a line's clip is kept in output/demo-video/narration/, so
 * only new or changed lines are voiced). In a scene, `await say(who, line)` shows the line
 * as caption(who, line) does and starts speaking it; `{ caption: 'Shorter words' }` shows
 * other words, `{ caption: false }` shows none and leaves a title card up. say() first
 * waits for the line before it to end, and a breath, so lines never overlap, then returns
 * at once: the scene acts while the line is spoken. `await said()` waits for the line to
 * end (`said(500)`: and half a second more). A scene never ends, and a title card is never
 * replaced, before the line has. The film is `<name>.mp4`, its picture alone
 * `<name>.silent.mp4`, and a table of the lines (cue, length, gap to the next) is printed.
 * A film with no `narration` is silent, as before.
 *
 * Every run starts a browser with nothing stored, so a film always begins from the
 * seeded demo. The browser reaches the local server and, for the app's web fonts, Google
 * Fonts; nothing else (the demo profile's portrait shows as its initials). `--offline`
 * keeps the fonts off the internet too: they are drawn with this Mac's own fonts. Next to
 * the film, `<name>.scenes.json` gives each scene's title, the second it starts in the
 * film, and the captions, cards and spoken lines in it, in order. `--only=2,3` records
 * some scenes (the others run their set-up, without pauses or speech) and `--fast`
 * shortens every pause and does not wait for a spoken line (lines may then overlap), both
 * for checking a film quickly.
 *
 * For a spoken film: `--silent` films it without its voice (captions still show).
 * `--revoice=2,5` voices lines 2 and 5 of `narration` again before filming, for a take
 * that sounds wrong. `--remix` does not film: it lays the clips over the kept
 * `<name>.silent.mp4` again at the cues in `<name>.scenes.json` (with `--revoice`, after
 * voicing those lines again), and warns when a line now runs into the next.
 *
 * Needs: Google Chrome, ffmpeg and (for a spoken film) ffprobe. DEMO_BROWSER_CHANNEL picks
 * another browser.
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { clipSeconds, voiceLines } from './narrate.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../..')
const DIST = path.join(ROOT, 'dist')
const OUT = path.join(ROOT, 'output/demo-video')
const WIDTH = 1600
const HEIGHT = 900
const ACCOUNT = '2000290'

const option = (name) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3)
const NAME = option('film')
const FAST = process.argv.includes('--fast')
const OFFLINE = process.argv.includes('--offline')
const ONLY = option('only')?.split(',').map(Number)
const SILENT = process.argv.includes('--silent')
const REMIX = process.argv.includes('--remix')
const REVOICE = option('revoice')?.split(',').map(Number)

const FILMS = path.join(HERE, 'films')
const known = fs.existsSync(FILMS) ? fs.readdirSync(FILMS).filter((file) => file.endsWith('.mjs')).map((file) => file.slice(0, -4)) : []
if (!NAME || !known.includes(NAME)) {
  console.error(`Name a film: --film=<name>. The films are ${known.join(', ') || 'none yet'} (scripts/demo-video/films/).`)
  process.exit(1)
}
if (!REMIX && !fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('No build found. Run `npm run build` first.')
  process.exit(1)
}
const { default: scenesOf, narration } = await import(pathToFileURL(path.join(FILMS, `${NAME}.mjs`)).href)

// ── The voice: every line the film says, as a clip, before anything is filmed ──
const LINES = Object.values(narration ?? {})
const again = (REVOICE ?? []).map((number) => LINES[number - 1])
if (again.includes(undefined)) {
  console.error(`--revoice takes line numbers from 1 to ${LINES.length}: the lines of \`narration\` in scripts/demo-video/films/${NAME}.mjs.`)
  process.exit(1)
}
let voices = new Map()
if (LINES.length && !SILENT) {
  console.log(`Narration: ${LINES.length} lines`)
  voices = await voiceLines(LINES, { dir: path.join(OUT, 'narration'), force: new Set(again) }).catch((error) => {
    console.error(error.message)
    process.exit(1)
  })
}

/** Lays each spoken line over the silent film at its cue, in one ffmpeg run: the film with its voice. */
function mix(silent, cues, film) {
  const delayed = cues.map((cue, index) => `[${index + 1}:a]adelay=${Math.round(cue.at * 1000)}:all=1[a${index}]`)
  const mixed = `${cues.map((_, index) => `[a${index}]`).join('')}amix=inputs=${cues.length}:normalize=0,aresample=48000,alimiter=limit=0.95:level=false,apad=whole_dur=${clipSeconds(silent)}[a]`
  const made = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, ...cues.flatMap((cue) => ['-i', cue.file]), '-filter_complex', `${delayed.join(';')};${mixed}`, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', film], { stdio: 'inherit' })
  return made.status === 0
}

/** The spoken lines as they sit in the film: each one's cue, its length, and the quiet before the next. */
function report(cues, filmSeconds) {
  console.log('\nline     cue    clip   gap to next')
  const late = []
  for (const [index, cue] of cues.entries()) {
    const next = cues[index + 1]
    const gap = (next?.at ?? filmSeconds) - cue.at - cue.seconds
    const line = LINES.indexOf(cue.text) + 1
    console.log(`${String(line).padStart(4)}  ${cue.at.toFixed(2).padStart(6)}  ${cue.seconds.toFixed(2).padStart(6)}  ${gap.toFixed(2).padStart(6)}${next ? '' : ' (to the end)'}${gap < 0 ? '  ← overlaps' : ''}`)
    if (gap < 0) late.push(`Warning: line ${line} runs ${(-gap).toFixed(2)} s ${next ? `into line ${LINES.indexOf(next.text) + 1}` : 'past the end of the film'}: "${cue.text}"`)
  }
  for (const warning of late) console.warn(warning)
}

// ── --remix: the kept silent film and its cues, with the clips as they are now ──
if (REMIX) {
  const silent = path.join(OUT, `${NAME}.silent.mp4`)
  const scenesFile = path.join(OUT, `${NAME}.scenes.json`)
  const record = fs.existsSync(silent) && fs.existsSync(scenesFile) ? JSON.parse(fs.readFileSync(scenesFile, 'utf8')) : null
  const spoken = record?.scenes.flatMap((scene) => scene.narration ?? []) ?? []
  if (!spoken.length || SILENT) {
    console.error(`--remix needs output/demo-video/${NAME}.silent.mp4 and the cues in ${NAME}.scenes.json: film it with its narration once first.`)
    process.exit(1)
  }
  for (const entry of spoken) {
    const clip = voices.get(entry.text)
    if (!clip) {
      console.error(`The filmed line "${entry.text}" is no longer in the film's narration: film it again.`)
      process.exit(1)
    }
    entry.seconds = Number(clip.seconds.toFixed(2))
  }
  const film = path.join(OUT, `${NAME}.mp4`)
  if (!mix(silent, spoken.map((entry) => ({ ...entry, file: voices.get(entry.text).file })), film)) {
    console.error('ffmpeg could not add the narration.')
    process.exit(1)
  }
  fs.writeFileSync(scenesFile, `${JSON.stringify(record, null, 2)}\n`)
  console.log(`\n${path.relative(ROOT, film)}  (mixed again: ${spoken.length} spoken lines)`)
  report(spoken, clipSeconds(silent))
  process.exit(0)
}

// ── The build, served as the app is in production: any unknown path is the app ──
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg' }
/** This Mac's own fonts, standing in for the app's web fonts (see the browser below). */
const STAND_IN_FONTS = { sans: '/System/Library/Fonts/SFNS.ttf', serif: '/System/Library/Fonts/NewYork.ttf', mono: '/System/Library/Fonts/SFNSMono.ttf' }
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  const font = /^\/__fonts\/(\w+)\.ttf$/.exec(pathname)?.[1]
  if (font && STAND_IN_FONTS[font] && fs.existsSync(STAND_IN_FONTS[font])) {
    res.writeHead(200, { 'Content-Type': 'font/ttf' })
    fs.createReadStream(STAND_IN_FONTS[font]).pipe(res)
    return
  }
  const wanted = path.join(DIST, pathname)
  const file = wanted.startsWith(DIST) && fs.existsSync(wanted) && fs.statSync(wanted).isFile() ? wanted : path.join(DIST, 'index.html')
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const ORIGIN = `http://127.0.0.1:${server.address().port}`

// ── What is drawn over the page: the pointer, the caption, the title card ──────
// Runs in every document, before the app. The caption and card survive a reload.
// A caption sits above a product page's Add to cart bar while it shows (--sf-bottom-bar, as the
// store's chat button does). A caption is one line up to 1,180px wide (a fixed box at left: 50% would otherwise wrap at
// half the page), and the pointer hides behind a card.
function overlay() {
  const css = `
    #dv-cursor { position: fixed; left: 0; top: 0; z-index: 2147483647; width: 26px; height: 26px; margin: -3px 0 0 -3px; pointer-events: none; transition: transform .12s ease, opacity .25s ease .5s; }
    #dv-cursor.is-down { transform: scale(.82); }
    #dv-ring { position: fixed; z-index: 2147483646; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; border: 3px solid #2f7ef5; opacity: 0; pointer-events: none; }
    #dv-ring.is-on { animation: dv-ring .5s ease-out; }
    @keyframes dv-ring { from { opacity: .9; transform: scale(.35); } to { opacity: 0; transform: scale(1.25); } }
    #dv-caption { position: fixed; left: 50%; bottom: calc(34px + var(--sf-bottom-bar, 0px)); z-index: 2147483645; transform: translate(-50%, 16px); width: max-content; max-width: 1180px; display: flex; align-items: center; gap: 14px; padding: 14px 24px 14px 14px; border-radius: 999px; background: rgba(13, 22, 48, .94); color: #fff; font: 600 25px/1.25 Figtree, Inter, system-ui, sans-serif; box-shadow: 0 10px 34px rgba(0, 0, 0, .28); opacity: 0; pointer-events: none; transition: opacity .35s ease, transform .35s ease, bottom .25s ease; }
    #dv-caption.is-on { opacity: 1; transform: translate(-50%, 0); }
    #dv-who { flex: none; padding: 6px 14px; border-radius: 999px; font-size: 17px; letter-spacing: .04em; text-transform: uppercase; background: #fff; color: #0d1630; }
    #dv-who[data-who="Merchant"] { background: #8fd3ff; }
    #dv-card { position: fixed; inset: 0; z-index: 2147483644; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px; padding: 80px; background: #0d1630; color: #fff; text-align: center; font-family: Figtree, Inter, system-ui, sans-serif; opacity: 0; pointer-events: none; transition: opacity .6s ease; }
    #dv-card.is-on { opacity: 1; }
    #dv-card.is-on ~ #dv-cursor { opacity: 0; transition: none; }
    #dv-card h1 { margin: 0; font-size: 84px; line-height: 1.05; font-weight: 700; letter-spacing: -.02em; }
    #dv-card p { margin: 0; max-width: 1100px; font-size: 34px; line-height: 1.35; color: #c9d4f2; text-wrap: balance; }
    #dv-card small { margin-top: 26px; font-size: 22px; letter-spacing: .14em; text-transform: uppercase; color: #8fd3ff; }
    html { scroll-behavior: smooth; }
  `
  const build = () => {
    if (document.getElementById('dv-caption')) return
    document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }))
    document.body.insertAdjacentHTML('beforeend', `
      <div id="dv-card"><h1></h1><p></p><small></small></div>
      <div id="dv-caption"><span id="dv-who"></span><span id="dv-text"></span></div>
      <div id="dv-ring"></div>
      <svg id="dv-cursor" viewBox="0 0 26 26"><path d="M3 2l17 9.6-7.3 1.9-2.5 7.2z" fill="#0d1630" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>`)
    const cursor = document.getElementById('dv-cursor')
    const ring = document.getElementById('dv-ring')
    addEventListener('mousemove', (e) => { cursor.style.left = `${e.clientX}px`; cursor.style.top = `${e.clientY}px` }, true)
    addEventListener('mousedown', (e) => {
      cursor.classList.add('is-down')
      ring.style.left = `${e.clientX}px`
      ring.style.top = `${e.clientY}px`
      ring.classList.remove('is-on')
      void ring.offsetWidth
      ring.classList.add('is-on')
    }, true)
    addEventListener('mouseup', () => cursor.classList.remove('is-down'), true)
    const saved = JSON.parse(sessionStorage.getItem('dv') ?? '{}')
    if (saved.card) window.__dv.card(...saved.card)
    else if (saved.caption) window.__dv.caption(...saved.caption)
  }
  const keep = (part) => sessionStorage.setItem('dv', JSON.stringify(part))
  window.__dv = {
    caption(who, text) {
      keep({ caption: [who, text] })
      document.getElementById('dv-card').classList.remove('is-on')
      // A caption with no text fades out as it was: its words and role stay until it is gone.
      if (text) {
        document.getElementById('dv-who').textContent = who
        document.getElementById('dv-who').dataset.who = who
        document.getElementById('dv-text').textContent = text
      }
      document.getElementById('dv-caption').classList.toggle('is-on', !!text)
      document.documentElement.classList.toggle('dv-captioned', !!text)
    },
    card(title, line, foot) {
      keep({ card: [title, line, foot] })
      const card = document.getElementById('dv-card')
      card.querySelector('h1').textContent = title
      card.querySelector('p').textContent = line
      card.querySelector('small').textContent = foot ?? ''
      document.getElementById('dv-caption').classList.remove('is-on')
      card.classList.add('is-on')
    },
  }
  // The film's own scrolls glide (html { scroll-behavior: smooth }). The app's jump, as they do in
  // any browser: a page the router opens at its top shows its top at once, not after a glide up.
  const scrollWindow = window.scrollTo.bind(window)
  window.scrollTo = (...args) => (args.length === 1 && args[0] && typeof args[0] === 'object' && !args[0].behavior
    ? scrollWindow({ ...args[0], behavior: 'instant' })
    : scrollWindow(...args))
  if (document.body) build()
  else addEventListener('DOMContentLoaded', build)
}

// ── The browser ────────────────────────────────────────────────────────────
// Each film has its own frames folder, so two films can be recorded at once.
const RAW = path.join(OUT, `raw-${NAME}`)
fs.rmSync(RAW, { recursive: true, force: true })
fs.mkdirSync(RAW, { recursive: true })
const browser = await chromium.launch({ channel: process.env.DEMO_BROWSER_CHANNEL ?? 'chrome' })
// 1600×900 of page at 1.2 device pixels each is a 1920×1080 picture: the film's own size.
const context = await browser.newContext({
  viewport: { width: WIDTH, height: HEIGHT },
  deviceScaleFactor: 1.2,
  colorScheme: 'light',
  // The demo stores sell in US dollars to US shoppers, so the browser is a US one.
  locale: 'en-US',
})
await context.addInitScript(overlay)
// A request to anywhere but the local server is refused, except the app's web fonts: the film
// shows the store's own type, as any browser does. The app also asks the internet for the demo
// profile's portrait (the film shows its initials instead). With --offline the fonts are answered
// here with this Mac's own sans, serif and mono, so the page keeps a font of the right kind (a
// store font named with no fallback would otherwise be Times).
await context.route((url) => /^(https?|wss?):$/.test(url.protocol) && url.origin !== ORIGIN, (route) => {
  const url = new URL(route.request().url())
  if (!OFFLINE && (url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com')) return route.continue()
  if (url.host !== 'fonts.googleapis.com') return route.abort()
  const css = url.searchParams.getAll('family').map((family) => {
    const name = family.split(':')[0]
    const kind = /mono|inconsolata/i.test(name) ? 'mono' : /serif/i.test(name) ? 'serif' : 'sans'
    return `@font-face { font-family: '${name}'; font-weight: 100 1000; src: url('${ORIGIN}/__fonts/${kind}.ttf'); }`
  })
  return route.fulfill({ contentType: 'text/css', body: css.join('\n') })
})
const page = await context.newPage()
page.setDefaultTimeout(15000)

// The picture: every frame the browser paints, saved with the moment it was painted
// (seconds since 1970). A still page paints nothing, and each frame is held until the next.
const frames = []
const cdp = await context.newCDPSession(page)
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  const file = path.join(RAW, `${String(frames.length).padStart(6, '0')}.jpg`)
  fs.writeFileSync(file, Buffer.from(data, 'base64'))
  frames.push({ file, at: metadata.timestamp })
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
})
let filming = false
/** Starts the recording once a card is fully faded in, so the film's first frame is the title card. */
async function startFilming() {
  if (filming) return
  filming = true
  await page.waitForTimeout(700)
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 })
}

// ── How the film moves ─────────────────────────────────────────────────────
let quiet = false // true while a skipped scene's set-up runs
const marks = [] // one per scene, times in seconds since 1970 until the film's own clock is known
const now = () => Date.now() / 1000
/** Every pause is stretched by this, so a caption can be read at a calm pace. */
const PACE = 1.35
const pause = (ms) => page.waitForTimeout(quiet ? 30 : FAST ? ms / 6 : ms * PACE)
let carded = false // true while a title card is up
let spokenUntil = 0 // when the line being spoken ends, in seconds since 1970
/** Waits until the line being spoken has ended, and `extra` ms more. */
async function said(extra = 0) {
  const wait = quiet || FAST ? 0 : (spokenUntil - now()) * 1000 + extra
  if (wait > 0) await page.waitForTimeout(wait)
}
async function caption(who, line) {
  if (carded) await said()
  carded = false
  await page.evaluate(([w, t]) => window.__dv.caption(w, t), [who, line])
  if (line) marks.at(-1)?.captions.push({ at: now(), who, text: line })
}
async function card(title, line, foot) {
  if (carded) await said()
  carded = true
  await page.evaluate(([t, l, f]) => window.__dv.card(t, l, f), [title, line, foot])
  marks.at(-1)?.cards.push({ at: now(), title, line, foot: foot ?? '' })
}
/**
 * Speaks a line of the film's `narration` and shows it as a caption (`shown`: other words, or
 * false for no caption). Waits for the line before it, then returns as this one starts.
 */
async function say(who, line, { caption: shown } = {}) {
  if (!LINES.includes(line)) throw new Error(`say(): "${line}" is not in the \`narration\` that scripts/demo-video/films/${NAME}.mjs exports, so it has no voice.`)
  await said(350)
  if (shown !== false) await caption(who, shown ?? line)
  const clip = voices.get(line)
  if (!clip || quiet) return
  const at = now()
  marks.at(-1).narration.push({ at, seconds: clip.seconds, text: line, file: clip.file })
  spokenUntil = at + clip.seconds
}
const text = (value, exact = true) => page.getByText(value, { exact })

async function moveTo(target) {
  await target.scrollIntoViewIfNeeded()
  await pause(250)
  const box = await target.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: quiet || FAST ? 2 : 30 })
}

async function click(target, after = 900) {
  await moveTo(target)
  await pause(280)
  await target.click()
  await pause(after)
}

async function type(target, value, after = 500) {
  await click(target, 200)
  await target.fill('')
  await target.pressSequentially(value, { delay: quiet || FAST ? 0 : 80 })
  await pause(after)
}

/** Closes the app's messages (toasts), so one from the page being left does not follow into the next. */
const closeMessages = () => page.evaluate(() => document.querySelectorAll('.mp-toast button').forEach((button) => button.click()))

/** Goes to a page of the app the way a link would: no reload, so nothing flashes. */
async function go(to, settle = 1400) {
  await closeMessages()
  await page.evaluate((p) => document.querySelector('#app').__vue_app__.config.globalProperties.$router.push(p), to)
  await page.waitForLoadState('networkidle')
  await pause(settle)
}

/** Scrolls the window (the storefront's scroller; admin pages may scroll an inner element instead). */
const scrollTo = async (top, after = 1500) => {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'smooth' }), top)
  await pause(after)
}

const ctx = { page, ORIGIN, ACCOUNT, WIDTH, HEIGHT, pause, caption, say, said, card, click, type, moveTo, go, scrollTo, text, closeMessages, startFilming }
const SCENES = scenesOf(ctx)

// ── The scenes ─────────────────────────────────────────────────────────────
try {
  for (const [index, [title, scene]] of SCENES.entries()) {
    quiet = !!ONLY && !ONLY.includes(index + 1)
    marks.push({ scene: index + 1, title, start: now(), captions: [], cards: [], narration: [] })
    console.log(`${String(index + 1).padStart(2)}  ${title}${quiet ? '  (set-up only)' : ''}`)
    await scene()
    await said()
  }
} catch (error) {
  await page.screenshot({ path: path.join(OUT, `${NAME}-failed.png`) })
  console.error(`\nStopped in scene ${marks.at(-1)?.scene} (${marks.at(-1)?.title}). See output/demo-video/${NAME}-failed.png\n`)
  console.error(error)
  process.exitCode = 1
}

// The film ends when the last scene does: a still page paints no frames, so the last frame
// can be seconds older (a closing card over a quiet page would otherwise be cut short).
const stopped = now()
await cdp.send('Page.stopScreencast').catch(() => {})
const ended = frames.at(-1) ? Math.max(frames.at(-1).at + 0.5, stopped) : 0
await context.close()
await browser.close()
server.close()
if (!frames.length) {
  console.error('Nothing was filmed: the first scene must call startFilming().')
  process.exit(1)
}

// ── The film: 1080p H.264, which Teams, PowerPoint and phones all play ──────
// Each frame is shown from its own moment until the next one's.
const base = process.exitCode ? `${NAME}-failed` : NAME
const list = path.join(RAW, 'frames.txt')
const entries = frames.map((frame, index) => `file '${frame.file}'\nduration ${Math.max(0.001, (frames[index + 1]?.at ?? ended) - frame.at).toFixed(4)}`)
fs.writeFileSync(list, `${entries.join('\n')}\nfile '${frames.at(-1).file}'\n`)
const film = path.join(OUT, `${base}.mp4`)
// A spoken film is first made silent, as any film is, and kept: --remix lays the voice over it again.
const narrated = marks.some((mark) => mark.narration.length)
const silent = narrated ? path.join(OUT, `${base}.silent.mp4`) : film
const made = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-vf', 'fps=30,scale=1920:1080:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', silent], { stdio: 'inherit' })
if (made.status !== 0) {
  console.error(`ffmpeg could not make the film. The frames are in ${path.relative(ROOT, RAW)}`)
  process.exit(1)
}
fs.rmSync(RAW, { recursive: true, force: true })

// The film's clock starts at its first frame; a scene set up before it starts at 0.
const second = (at, digits = 1) => Number(Math.max(0, at - frames[0].at).toFixed(digits))
// A spoken line's cue is kept to the hundredth of a second: it is where its clip is laid.
const spoken = marks.map((mark) => mark.narration.map((entry) => ({ ...entry, at: second(entry.at, 2), seconds: Number(entry.seconds.toFixed(2)) })))
if (narrated && !mix(silent, spoken.flat(), film)) {
  console.error(`ffmpeg could not add the narration. The silent film is ${path.relative(ROOT, silent)}`)
  process.exit(1)
}
fs.writeFileSync(path.join(OUT, `${base}.scenes.json`), `${JSON.stringify({
  film: NAME,
  file: path.relative(ROOT, film),
  fast: FAST,
  narrated,
  seconds: second(ended),
  scenes: marks.map((mark, index) => ({
    scene: mark.scene,
    title: mark.title,
    start: second(mark.start),
    captions: mark.captions.map((entry) => ({ ...entry, at: second(entry.at) })),
    cards: mark.cards.map((entry) => ({ ...entry, at: second(entry.at) })),
    narration: spoken[index].map(({ at, seconds, text }) => ({ at, seconds, text })),
  })),
}, null, 2)}\n`)
console.log(`\n${path.relative(ROOT, film)}  (${second(ended)} s, ${(fs.statSync(film).size / 1e6).toFixed(1)} MB, ${frames.length} frames filmed${narrated ? `, ${spoken.flat().length} spoken lines` : ''})`)
if (narrated) report(spoken.flat(), clipSeconds(silent))
