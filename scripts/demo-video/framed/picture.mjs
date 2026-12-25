/**
 * Draws a framed film: opens stage.html in a few pages at once, asks each for its part of the film one
 * frame at a time, and joins the parts. Nothing is recorded as it plays, so no frame is ever late.
 */
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const PAGES = 4

export async function openStage(origin) {
  const browser = await chromium.launch({ channel: process.env.DEMO_BROWSER_CHANNEL ?? 'chrome' })
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
    page.on('pageerror', (error) => console.error(String(error)))
    await page.goto(`${origin}/__film/stage.html`)
    await page.waitForFunction('window.ready', null, { timeout: 30000 })
    const cdp = await page.context().newCDPSession(page)
    return async (second) => {
      await page.evaluate((at) => window.draw(at), second)
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true })
      return Buffer.from(data, 'base64')
    }
  }
  return { open, close: () => browser.close() }
}

export async function drawPicture({ origin, cut, raw, file, fps = 60, from = 0, to = cut.seconds }) {
  const first = Math.round(from * fps)
  const frames = Math.round(to * fps) - first
  const stage = await openStage(origin)
  let done = 0
  try {
    const parts = await Promise.all(Array.from({ length: PAGES }, async (_, index) => {
      const start = first + Math.floor((frames * index) / PAGES)
      const stop = first + Math.floor((frames * (index + 1)) / PAGES)
      const frame = await stage.open()
      const part = path.join(raw, `part-${index}.mp4`)
      const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-',
        '-vf', 'scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-threads', '2', part], { stdio: ['pipe', 'inherit', 'inherit'] })
      const closed = once(ffmpeg, 'close')
      for (let number = start; number < stop; number++) {
        if (!ffmpeg.stdin.write(await frame(number / fps))) await once(ffmpeg.stdin, 'drain')
        done += 1
        if (done % 600 === 0) console.log(`  ${done} of ${frames} frames`)
      }
      ffmpeg.stdin.end()
      if ((await closed)[0] !== 0) throw new Error('ffmpeg could not make a part of the picture.')
      return part
    }))
    const list = path.join(raw, 'parts.txt')
    fs.writeFileSync(list, parts.map((part) => `file '${part}'`).join('\n'))
    if (spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', file], { stdio: 'inherit' }).status !== 0) throw new Error('ffmpeg could not join the parts.')
  } finally {
    await stage.close()
  }
}
