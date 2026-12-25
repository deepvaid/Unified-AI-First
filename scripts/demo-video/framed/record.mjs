/**
 * Films the app for a framed film: the app alone, with nothing drawn over it. Each take is a folder of
 * the frames Chrome painted, and a record of when each was painted, where the pointer went, what was
 * pressed or typed, and the moments the film names (`mark`). picture.mjs cuts the film from them.
 *
 * Chrome runs at two device pixels to one (a real screen's scale, not an emulated one: Chrome's screen
 * recording ignores that), so a close-up is as sharp as the whole window.
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

/** Chrome's own bar above a page, when it runs without a window. */
const CHROME_BAR = 87

export async function recordTakes({ takes, size, origin, raw, only }) {
  const browser = await chromium.launch({
    channel: process.env.DEMO_BROWSER_CHANNEL ?? 'chrome',
    args: ['--force-device-scale-factor=2', `--window-size=${size.width},${size.height + CHROME_BAR}`, '--hide-scrollbars'],
  })
  const newContext = async () => {
    const context = await browser.newContext({ viewport: null, colorScheme: 'light', locale: 'en-US', timezoneId: 'America/New_York' })
    // The app's own built-in rules answer, not the AI: the film is the same every time.
    await context.route((url) => /^(https?|wss?):$/.test(url.protocol) && url.origin !== origin && !/^fonts\.(googleapis|gstatic)\.com$/.test(url.host), (route) => route.abort())
    await context.route('**/api/**', (route) => route.fulfill({ status: 204, body: '' }))
    await context.addInitScript(() => {
      if (window.top === window) localStorage.setItem('app-theme-mode', 'light')
      // No red lines under a shop's name: they are this browser's spelling check, not the app's.
      addEventListener('DOMContentLoaded', () => { document.documentElement.spellcheck = false })
    })
    return context
  }
  const now = () => Date.now() / 1000

  /** Runs one take: `film` gets what it needs to act, and everything it does is written down. */
  async function take(name, page, film) {
    if (only && !only.includes(name)) return film(stage(page, null))
    const folder = path.join(raw, name)
    fs.rmSync(folder, { recursive: true, force: true })
    fs.mkdirSync(folder, { recursive: true })
    const log = { frames: [], pointer: [], events: [], marks: {} }
    await page.bringToFront()
    const cdp = await page.context().newCDPSession(page)
    cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      const file = `${String(log.frames.length).padStart(5, '0')}.jpg`
      fs.writeFileSync(path.join(folder, file), Buffer.from(data, 'base64'))
      log.frames.push(metadata.timestamp)
      cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    })
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: size.width * 2, maxHeight: size.height * 2, everyNthFrame: 1 })
    try {
      await film(stage(page, log))
    } finally {
      await cdp.send('Page.stopScreencast').catch(() => {})
      const start = log.frames[0] ?? now()
      const since = (at) => Number((at - start).toFixed(3))
      fs.writeFileSync(path.join(folder, 'take.json'), JSON.stringify({
        seconds: since(now()),
        frames: log.frames.map(since),
        pointer: log.pointer.map(([at, x, y]) => [since(at), Math.round(x), Math.round(y)]),
        events: log.events.map((event) => ({ ...event, at: since(event.at) })),
        marks: Object.fromEntries(Object.entries(log.marks).map(([mark, at]) => [mark, since(at)])),
      }))
      // Chrome paints only what changes, so a gap counts where the pointer was moving or a key was pressed.
      const acts = [...log.pointer.map(([at]) => at), ...log.events.map((event) => event.at)]
      const late = log.frames.filter((at, index) => at - log.frames[index - 1] > 0.06 && acts.filter((act) => act > log.frames[index - 1] && act < at).length > 1).length
      console.log(`  ${name}: ${log.frames.length} frames, ${since(now()).toFixed(1)} s${late > 6 ? `  ← stutters in ${late} places: film it again when this Mac is quieter` : ''}`)
    }
  }

  const places = new WeakMap() // where the pointer is on each page
  /** What a take acts with. Without a log it only does the work, as fast as it can. */
  function stage(page, log) {
    const wait = (ms) => page.waitForTimeout(log ? ms : Math.min(ms, 30))
    const note = (kind, more) => log?.events.push({ kind, at: now(), ...more })
    const at = async (target) => {
      if (typeof target.boundingBox !== 'function') return target
      const box = await target.boundingBox()
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    }
    /** Moves the pointer there along a slight curve, slowing down as a hand does. */
    async function glide(target, ms = 550) {
      const to = await at(target)
      const from = places.get(page) ?? { x: size.width * 0.62, y: size.height * 0.7 }
      const bend = Math.min(60, Math.hypot(to.x - from.x, to.y - from.y) * 0.12)
      const steps = log ? Math.max(2, Math.round(ms / 16)) : 1
      const began = now()
      for (let step = 1; step <= steps; step++) {
        const part = step / steps
        const eased = part < 0.5 ? 4 * part ** 3 : 1 - (-2 * part + 2) ** 3 / 2
        const x = from.x + (to.x - from.x) * eased
        const y = from.y + (to.y - from.y) * eased - Math.sin(Math.PI * eased) * bend
        log?.pointer.push([now(), x, y])
        await page.mouse.move(x, y)
        const early = began * 1000 + (ms * step) / steps - Date.now()
        if (log && early > 0) await page.waitForTimeout(early)
      }
      places.set(page, to)
      log?.pointer.push([now(), to.x, to.y])
    }
    async function press(target, { ms, hold = 120 } = {}) {
      if (!log && target.click) return target.click()
      await glide(target, ms)
      await wait(hold)
      note('press', await at(target))
      await page.mouse.down()
      await wait(70)
      await page.mouse.up()
    }
    /** Types into the focused field, a little unevenly. */
    async function type(text, ms = 42) {
      for (const [index, letter] of [...text].entries()) {
        note('key')
        await page.keyboard.type(letter)
        if (log) await page.waitForTimeout(ms * (0.75 + ((index * 37) % 50) / 100))
      }
    }
    return { page, wait, glide, press, type, note, mark: (name) => { if (log) log.marks[name] = now() } }
  }

  try {
    await takes({ newContext, take, origin })
  } finally {
    await browser.close()
  }
}
