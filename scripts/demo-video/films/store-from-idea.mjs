/**
 * Da Vinci opens a store from one sentence: the pottery studio from its first sentence to a booked
 * class, then three other ideas. 78 seconds, with music and no voice. A framed film (`framed/film.mjs`):
 * the takes are filmed from the app, then cut to the beat. `npm run demo:film -- --film=store-from-idea`.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PHOTOS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../public/storefront/oddfire')
const HOME = '/accounts/2000290'
const IDEA = 'Oddfire is a pottery studio. We make mugs, bowls and vases for people who like color on the table. Bold and playful look.'

/** The other three shops: the sentence, the look, the products with their prices. */
const OTHERS = {
  sauce: ['Small-batch hot sauce in three heats, for people who put it on everything', 'Bold and loud', 'Mild sauce is $9, medium sauce $10 and extra hot sauce $12'],
  dogs: ['Natural dog treats for picky eaters', 'Playful and bright', 'Peanut biscuits are $12, salmon chews $16 and sweet potato sticks $14'],
  candles: ['Soy candles in three scents, for quiet evenings', 'Calm and warm', 'Fig candle is $24, cedar candle $24 and sea salt candle $26'],
}

async function takes({ newContext, take, origin }) {
  const others = {}
  /** What every take of the page Da Vinci makes stores on needs. */
  const maker = (page) => {
    const pill = (name) => page.locator('.dvs__choices button').filter({ hasText: name })
    const answered = async () => {
      await page.locator('.dvs__working').waitFor({ state: 'visible', timeout: 1500 }).catch(() => {})
      await page.locator('.dvs__working').waitFor({ state: 'detached', timeout: 30000 })
    }
    return { pill, answered, box: page.locator('.dv-composer textarea').first(), send: page.locator('.dv-composer button[type=submit], .dv-composer__send').first(), frame: page.locator('.dv-store-frame'), shop: page.frameLocator('.dv-store-frame iframe') }
  }
  const openMaker = async (context) => {
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    await page.goto(`${origin}${HOME}/da-vinci/store`)
    await page.getByRole('button', { name: 'Turn voice off' }).click()
    await page.mouse.move(1130, 600)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(900)
    return page
  }

  /** A shop's own home page, as a shopper with a laptop finds it: one still take. */
  const openStorefront = async (context, home, name) => {
    const page = await context.newPage()
    await page.goto(home)
    await page.locator('h1').first().waitFor()
    await page.waitForLoadState('networkidle')
    await page.mouse.move(640, 755)
    await page.waitForTimeout(900)
    await take(name, page, ({ wait }) => wait(600))
    await page.close()
  }

  // ── The pottery studio ──────────────────────────────────────────────────
  const context = await newContext()
  const desk = await openMaker(context)
  const at = maker(desk)

  await take('ask', desk, async ({ wait, press, type, mark, note }) => {
    await wait(500)
    mark('open')
    await press(at.box, { ms: 700 })
    await wait(200)
    mark('typing')
    await type(IDEA, 26)
    mark('typed')
    await wait(350)
    const chooser = desk.waitForEvent('filechooser')
    await press(desk.getByRole('button', { name: 'Add photos' }))
    await (await chooser).setFiles(['mug-1', 'mug-2', 'bowl-1', 'bowl-2', 'vase-1', 'vase-2'].map((name) => path.join(PHOTOS, `${name}.jpg`)))
    await desk.locator('.dv-composer__photos li').nth(5).waitFor()
    mark('photos')
    note('drop')
    await wait(900)
    await press(at.send)
    mark('sent')
    await at.answered()
    mark('brand')
    await wait(2200)
    await press(desk.getByRole('button', { name: 'Open the brand book' }))
    mark('book')
    await wait(2600)
    await desk.keyboard.press('Escape')
    await wait(700)
    await press(at.pill('I love it'))
    mark('loved')
    await at.answered()
    mark('catalog')
    await wait(1200)
  })

  await take('catalog', desk, async ({ wait, press, type, mark }) => {
    await press(at.box)
    await wait(200)
    mark('typing')
    await type('Mugs are $28 and come in sunset, meadow and ocean, bowls are $34 and vases $62', 26)
    mark('typed')
    await wait(250)
    await press(at.send)
    await at.answered()
    mark('priced')
    await wait(1800)
    await press(at.pill('40 mugs'))
    mark('counted')
    await at.answered()
    mark('offer')
    await wait(1700)
    await press(at.pill('Add the set'))
    await at.answered()
    mark('set')
    await wait(2000)
    await press(at.pill('That’s everything'))
    mark('build')
    await desk.locator('.dv-store-frame__cover').waitFor()
    mark('building')
    await desk.locator('.dv-store-frame__cover').waitFor({ state: 'detached', timeout: 30000 })
    mark('store')
    await wait(2500)
  })

  await take('look', desk, async ({ page, wait, glide, press, mark, note }) => {
    await glide({ x: 900, y: 470 }, 600)
    await wait(300)
    mark('scroll')
    // The page glides down at one speed, slow at both ends, as a trackpad would take it.
    const shop = desk.frames().find((frame) => frame !== desk.mainFrame() && /storefront/.test(frame.url()))
    await shop.evaluate(() => new Promise((done) => {
      document.documentElement.style.scrollBehavior = 'auto'
      const far = document.documentElement.scrollHeight - innerHeight
      const began = performance.now()
      const step = (now) => {
        const part = Math.min(1, (now - began) / 5200)
        scrollTo(0, far * (part < 0.5 ? 2 * part * part : 1 - (-2 * part + 2) ** 2 / 2))
        if (part < 1) requestAnimationFrame(step)
        else done()
      }
      requestAnimationFrame(step)
    }))
    mark('foot')
    await wait(500)
    await shop.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' }))
    await wait(1200)
    mark('top')
    await press(at.frame.getByRole('button', { name: 'Launch' }))
    mark('launch')
    await wait(1500)
    await press(page.getByRole('button', { name: 'Open the store' }))
    mark('open')
    note('open')
    await wait(2600)
  })

  const channel = (await desk.evaluate((key) => JSON.parse(localStorage.getItem(key))[0].store.channelId, `mp.store-maker.v1:${HOME.split('/').at(-1)}`))
  const store = `${HOME}/sales_channels/${channel}`
  const openPhone = async (to) => {
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    await page.goto(`${origin}/__film/phone.html?at=${encodeURIComponent(`${store}/storefront${to}`)}`)
    const shop = page.frameLocator('iframe')
    await shop.locator('h1').first().waitFor()
    await page.waitForTimeout(1200)
    return { page, shop, inside: () => page.frames().find((frame) => frame.name() === 'phone') }
  }

  // ── A shopper buys a mug ────────────────────────────────────────────────
  const buyer = await openPhone('')
  await take('buy', buyer.page, async ({ wait, press, mark }) => {
    const { shop, inside } = buyer
    const glideTo = (top, ms) => inside().evaluate(([to, long]) => new Promise((done) => {
      document.documentElement.style.scrollBehavior = 'auto'
      const from = scrollY
      const began = performance.now()
      const step = (now) => {
        const part = Math.min(1, (now - began) / long)
        scrollTo(0, from + (to - from) * (1 - (1 - part) ** 3))
        if (part < 1) requestAnimationFrame(step)
        else done()
      }
      requestAnimationFrame(step)
    }), [top, ms])
    const topOf = async (target, room) => target.evaluate((el, gap) => el.getBoundingClientRect().top + scrollY - gap, room)
    const mug = shop.locator('a[href*="/products/mug-"]').first()
    await wait(700)
    mark('home')
    await glideTo(await topOf(mug, 130), 900)
    await wait(300)
    await press(mug, { ms: 400 })
    await shop.locator('input[value=Ocean]').waitFor({ state: 'attached' })
    mark('mug')
    await wait(900)
    await glideTo(await topOf(shop.locator('h1').first(), 330), 700)
    await wait(200)
    await press(shop.locator('label').filter({ hasText: 'Ocean' }).first(), { ms: 400 })
    mark('ocean')
    await wait(500)
    await press(shop.getByRole('button', { name: 'Add to cart' }).first(), { ms: 350 })
    mark('added')
    await wait(1600)
    mark('bag')
  })

  await take('pay', buyer.page, async ({ wait, press, mark }) => {
    const { shop, inside } = buyer
    await inside().evaluate((to) => { location.href = to }, `${store}/storefront/checkout`)
    await shop.getByRole('button', { name: 'Apple Pay' }).first().waitFor()
    await buyer.page.waitForTimeout(900)
    mark('checkout')
    await wait(500)
    await press(shop.getByRole('button', { name: 'Apple Pay' }).first(), { ms: 450 })
    await shop.getByRole('button', { name: 'Pay with Face ID' }).waitFor()
    mark('sheet')
    await wait(700)
    await press(shop.getByRole('button', { name: 'Pay with Face ID' }), { ms: 400 })
    mark('paid')
    await shop.getByText('Payment received').first().waitFor()
    mark('done')
    await wait(1800)
  })
  await openStorefront(context, `${origin}${store}/storefront`, 'oddfire')

  // ── Changes by chat, then a class to book ───────────────────────────────
  await take('change', desk, async ({ wait, press, type, mark }) => {
    await press(at.box)
    await wait(200)
    mark('typing')
    await type('Make it navy and mustard', 40)
    mark('typed')
    await wait(250)
    await press(at.send)
    await at.answered()
    mark('navy')
    await wait(2600)
    await press(at.frame.getByRole('button', { name: 'Undo' }).first())
    mark('undone')
    await wait(2200)
  })

  await take('class', desk, async ({ wait, press, type, mark }) => {
    await press(at.box)
    await wait(200)
    mark('typing')
    await type('Can people book a class?', 40)
    mark('typed')
    await wait(250)
    await press(at.send)
    await at.answered()
    mark('when')
    await wait(900)
    await press(at.pill('Saturdays at 10 and 2'))
    await at.answered()
    mark('many')
    await wait(700)
    await press(at.pill('8 people'))
    await at.answered()
    mark('cost')
    await wait(700)
    await press(at.pill('$45 each'))
    await at.answered()
    mark('page')
    await wait(2400)
    await press(at.frame.getByRole('button', { name: 'Publish' }))
    mark('published')
    await wait(1800)
  })

  // ── A shopper books, and the merchant sees it ───────────────────────────
  const office = await context.newPage()
  office.setDefaultTimeout(15000)
  await office.goto(`${origin}${store}/bookings`)
  await office.waitForLoadState('networkidle')
  await office.waitForTimeout(1200)
  const guest = await openPhone('/book')
  await take('book', guest.page, async ({ wait, glide, press, type, mark }) => {
    const { shop } = guest
    const show = (target, block = 'center') => target.evaluate((el, where) => el.scrollIntoView({ behavior: 'smooth', block: where }), block)
    await wait(600)
    mark('open')
    const time = shop.locator('label').filter({ hasText: '10 AM' }).first()
    await show(time)
    await wait(800)
    await press(time, { ms: 400 })
    mark('time')
    await wait(400)
    const name = shop.locator('#sf-book-name')
    await show(name)
    await wait(600)
    await press(name, { ms: 350 })
    await type('Ana Reyes', 55)
    await press(shop.locator('#sf-book-email'), { ms: 300 })
    await type('ana@example.com', 40)
    mark('filled')
    const book = shop.locator('.sf-book__send button')
    await show(book)
    await wait(700)
    const at = await book.boundingBox()
    await glide({ x: 195, y: at.y + at.height / 2 }, 400)
    await wait(300)
    mark('ready')
    await wait(200)
  })
  // The place is taken while the merchant's list is on screen, so the list shows it arrive.
  await take('bookings', office, async ({ wait, mark }) => {
    await wait(700)
    await guest.shop.locator('.sf-book__send button').evaluate((button) => button.click())
    await office.getByText('Ana Reyes').first().waitFor()
    mark('arrived')
    await wait(2200)
  })
  await take('booked', guest.page, async ({ wait, mark }) => {
    await guest.shop.getByRole('heading', { name: 'You’re booked' }).waitFor()
    await guest.inside().evaluate(() => scrollTo(0, 0))
    mark('booked')
    await wait(1500)
  })

  // ── Three other ideas ───────────────────────────────────────────────────
  await Promise.all(Object.entries(OTHERS).map(async ([key, [idea, feel, prices]]) => {
    const own = await newContext()
    const page = await openMaker(own)
    const its = maker(page)
    const say = async (text) => {
      await its.box.fill(text)
      await page.keyboard.press('Enter')
      await its.answered()
    }
    const pick = async (name) => {
      await its.pill(name).first().click()
      await its.answered()
    }
    await say(idea)
    await page.locator('.dvs__choices button').first().click()
    await its.answered()
    if (await its.pill('Decide for me').count() && !await its.pill('Calm and natural').count()) await pick('Decide for me')
    await say(feel)
    await pick('I love it')
    await say(prices)
    await say('30 of each')
    await pick('Keep the drawings')
    await pick('No set')
    await pick('That’s everything')
    await its.frame.locator('.dv-store-frame__cover').waitFor({ state: 'detached', timeout: 30000 })
    const made = await page.locator('.dv-store-frame iframe').getAttribute('src')
    await its.frame.getByRole('button', { name: 'Launch' }).click()
    await page.getByRole('button', { name: 'Open the store' }).click()
    await page.waitForTimeout(500)
    others[key] = { page, home: new URL(made.split('?')[0], origin).href }
  }))
  for (const [key, { page, home }] of Object.entries(others)) {
    await openStorefront(page.context(), home, key)
  }
}

// ── The cut, in beats: two to the second, so a bar is two seconds ─────────────
const BLUE = '#2355ee'
const VIOLET = '#6d3fe6'
const TEAL = '#0880ae'
const NIGHT = '#17133f'
// The shops' own colors, as Da Vinci chose them.
const APRICOT = '#ed9357'
const POWDER = '#8fb3ca'
const NAVY = '#172759'
const INK = '#28190f'
const WHITE = '#ffffff'

/** A place on a wall of four windows, two by two, as a camera: which place, and how far in. */
const wall = (at, place, near = 1) => {
  const scale = 0.6 * near
  const [x, y] = [[-1, -1], [1, -1], [-1, 1], [1, 1]][place]
  return [at, 640 - (x * 408 * near) / scale, 380 - (y * 250 * near) / scale, 1920 / scale]
}

const cut = {
  beat: 0.5,
  beats: 156,
  colors: [
    { at: 0, color: BLUE },
    { at: 16, color: VIOLET },
    { at: 32, color: TEAL },
    { at: 52, color: NIGHT },
    { at: 60, color: APRICOT, bloom: [1130, 560] },
    { at: 92, color: POWDER },
    { at: 96, color: APRICOT },
    { at: 100, color: NAVY, bloom: [560, 800] },
    { at: 105, color: APRICOT, bloom: [1500, 150] },
    { at: 124, color: POWDER },
    { at: 136, color: '#d2301c' },
    { at: 138, color: '#0b6b3a' },
    { at: 140, color: '#97573a' },
    { at: 142, color: BLUE },
    { at: 148, page: true },
  ],
  cards: [
    { at: 0, to: 4, text: 'One sentence.', size: 268, ink: WHITE, beats: [0, 1] },
    { at: 16, to: 20, text: 'Brand', size: 520, ink: WHITE },
    { at: 32, to: 36, text: 'Catalog', size: 440, ink: WHITE },
    { at: 52, to: 56, text: 'Store', size: 540, ink: WHITE },
    { at: 92, to: 96, text: 'Need more?', size: 330, ink: INK, beats: [0, 1] },
  ],
  behind: [{ at: 77, to: 92, text: 'Open', size: 440, ink: '#fff1e6', left: -375 }],
  shots: [
    // One sentence, and the photos.
    { take: 'ask', on: 'window', at: 4, to: 16, time: [[4, 'open'], [5.5, 'typing'], [10.25, 'typed'], [12, 'photos'], [14, 'sent-0.03'], [14, 'sent+0.12'], [16, 'brand-0.05']],
      camera: [[4, 640, 380, 1500], [5, 640, 380, 1470], [6.5, 640, 330, 860], [11, 640, 345, 830], [13.6, 640, 330, 860], [15, 560, 300, 1180], [16, 560, 300, 1150]] },
    // The brand.
    { take: 'ask', on: 'window', at: 20, to: 32, time: [[20, 'brand-0.05'], [22, 'brand+1.2'], [24.5, 'book-0.05'], [28, 'book+2.4'], [28, 'loved-0.75'], [30, 'loved'], [31, 'catalog'], [32, 'catalog+0.7']],
      camera: [[20, 640, 380, 1500], [20.6, 620, 380, 1440], [22, 590, 330, 860], [24, 590, 334, 840], [25.5, 640, 362, 1200], [28, 640, 362, 1170], [29.2, 600, 420, 1100], [30.4, 1020, 270, 640], [32, 1020, 270, 620]] },
    // The catalog.
    { take: 'catalog', on: 'window', at: 36, to: 52, time: [[36, 'typing-0.3'], [36.5, 'typing'], [39.5, 'typed'], [41, 'priced'], [44, 'counted'], [45, 'offer'], [48, 'set-0.95'], [49.5, 'set'], [52, 'set+1.7']],
      camera: [[36, 465, 700, 690], [39.6, 465, 703, 670], [41.2, 480, 390, 800], [44.4, 480, 400, 780], [46, 480, 300, 800], [48.4, 480, 380, 860], [50, 560, 350, 1000], [52, 560, 350, 980]] },
    // The store is built, shown and scrolled through.
    { take: 'catalog', on: 'window', at: 56, to: 64, leave: 'cut', time: [[56, 'building+0.1'], [60, 'store-0.85'], [61.25, 'store-0.25'], [64, 'store+1.2']],
      camera: [[56, 850, 420, 1000], [60, 850, 420, 900], [61.25, 640, 380, 1500], [64, 640, 380, 1460]] },
    { take: 'look', on: 'window', at: 64, to: 77, enter: 'cut', time: [[64, 'scroll-0.2'], [71, 'foot'], [71.5, 'foot+0.35'], [72.5, 'top'], [73.25, 'launch'], [74, 'launch+0.6'], [75.5, 'open'], [77, 'open+1.2']],
      camera: [[64, 640, 380, 1460], [66, 845, 440, 960], [70, 845, 440, 960], [72.6, 900, 330, 1000], [74, 640, 380, 1000], [75.4, 640, 400, 960], [76.4, 640, 330, 1300], [77, 640, 330, 1290]] },
    // A shopper buys a mug.
    { take: 'buy', on: 'phone', at: 77.5, to: 86, leave: 'cut', time: [[77.5, 'home'], [80, 'mug'], [80, 'mug+0.05'], [82.5, 'ocean'], [84, 'added'], [86, 'bag-0.3']],
      camera: [[77.5, -211, 380, 1500], [80, -200, 380, 1460], [82, -157, 420, 1300], [86, -146, 420, 1260]] },
    { take: 'pay', on: 'phone', at: 86, to: 92, enter: 'cut', time: [[86, 'checkout'], [87.5, 'sheet'], [89, 'paid'], [90, 'done'], [92, 'done+1']],
      camera: [[86, -179, 380, 1380], [88.6, -173, 380, 1360], [90, -141, 300, 1240], [92, -135, 300, 1220]] },
    // Change it by chat, and take it back.
    { take: 'change', on: 'window', at: 96, to: 107, leave: 'cut', time: [[96, 'typing-0.4'], [96.75, 'typing'], [98.5, 'typed'], [100, 'navy'], [104, 'navy+1.7'], [105, 'undone'], [107, 'undone+1.2']],
      camera: [[96, 640, 380, 1500], [97, 330, 560, 900], [98.8, 330, 560, 880], [100, 640, 380, 1420], [104, 640, 380, 1380], [107, 640, 380, 1420]] },
    // A new feature.
    { take: 'class', on: 'window', at: 107, to: 124, enter: 'cut', time: [[107, 'typing-0.3'], [107.5, 'typing'], [109.5, 'typed'], [111, 'when'], [113, 'many'], [114.75, 'cost'], [116, 'page-0.35'], [116.5, 'page'], [121, 'published-0.4'], [121.75, 'published'], [124, 'published+1.3']],
      camera: [[107, 640, 380, 1420], [108.5, 300, 560, 860], [109.6, 300, 560, 850], [111.4, 300, 420, 860], [115.8, 300, 420, 840], [117.4, 850, 400, 940], [120.6, 850, 400, 920], [122, 700, 380, 1340], [124, 700, 380, 1320]] },
    // Someone books, and the merchant sees it.
    { take: 'bookings', on: 'window', at: 127.5, to: 136, hand: false, time: [[127.5, 0], [132, 'arrived'], [136, 'arrived+2']],
      camera: [[127.5, 380, 420, 1180], [131, 390, 420, 1180], [133, 420, 440, 1020], [136, 420, 440, 1000]] },
    { take: 'book', on: 'phone', at: 124.5, to: 131.5, leave: 'cut', time: [[124.5, 'open'], [126.5, 'time'], [130.5, 'filled'], [131.5, 'ready']],
      camera: [[124.5, 195, 380, 1420], [127.4, 195, 380, 1400], [128.6, 640, 380, 1500], [131.5, 640, 380, 1500]] },
    { take: 'booked', on: 'phone', at: 131.5, to: 136, enter: 'cut', hand: false, time: [[131.5, 'booked']],
      camera: [[131.5, 640, 380, 1500], [136, 640, 380, 1500]] },
    // Any idea: three more shops, then all four on one wall.
    { take: 'sauce', on: 'window', at: 136, to: 138, hand: false, time: [[136, 0]], camera: [[136, 640, 380, 1420], [138, 640, 380, 1340]] },
    { take: 'dogs', on: 'window', at: 138, to: 140, hand: false, time: [[138, 0]], camera: [[138, 640, 380, 1420], [140, 640, 380, 1340]] },
    { take: 'oddfire', on: 'window', at: 142, to: 148, hand: false, time: [[142, 0]], camera: [wall(142, 0), wall(148, 0, 1.06)] },
    { take: 'sauce', on: 'window', at: 142.5, to: 148, hand: false, time: [[142, 0]], camera: [wall(142, 1), wall(148, 1, 1.06)] },
    { take: 'dogs', on: 'window', at: 143, to: 148, hand: false, time: [[143, 0]], camera: [wall(142, 2), wall(148, 2, 1.06)] },
    { take: 'candles', on: 'window', at: 140, to: 148, hand: false, time: [[140, 0]], camera: [[140, 640, 380, 1420], [141.6, 640, 380, 1360], wall(142.8, 3, 1.008), wall(148, 3, 1.06)] },
  ],
  // The merchant's list gets its first name, and a shopper has paid.
  chimes: [90, 132],
  music: {
    home: 15, // the bar the tune comes home to: the store, at the half minute
    chords: { 0: 'D', 34: 'G', 35: 'B', 36: 'A', 37: 'D', 38: 'D' },
    pad: [[0, 16], [20, 32], [36, 52], [56, 92], [96, 152]],
    bright: [[60, 92], [124, 152]],
    mallets: [[4, 16], [20, 32], [36, 52], [56, 92], [96, 148]],
    full: [[24, 32], [36, 52], [60, 92], [100, 148]],
    soft: [[8, 16], [20, 32]],
    kick: [[36, 52], [60, 92], [100, 148]],
    clap: [[44, 52], [60, 92], [108, 148]],
    shaker: [[19, 32], [35, 52], [60, 92], [99, 148]],
    bass: [[20, 32], [36, 52], [60, 92], [96, 148]],
    lead: [[60, 76], [124, 148]],
    stabs: [[0, 'D'], [1, 'D', 0.9], [16, 'A'], [32, 'A'], [52, 'B'], [60, 'G'], [92, 'G'], [93, 'G', 0.9], [100, 'B', 0.6], [136, 'G', 0.7], [138, 'G', 0.7], [140, 'B', 0.7], [142, 'B', 0.7], [148, 'D', 0.8]],
    whooshes: [4, 16, 20, 32, 36, 52, 56, 60, 77.5, 92, 96, 124.5, 136, 138, 140, 142, 148],
    risers: [[56, 60], [144, 148]],
    last: { at: 148, notes: [62, 66, 69, 74, 78, 81] },
  },
  end: { at: 148, title: '<span>What will you</span> sell?', foot: 'Da Vinci by Maropost' },
}

export const framed = { size: { width: 1280, height: 760 }, takes, cut }
