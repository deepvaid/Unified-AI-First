/**
 * Takes the pictures of the B2B walkthrough (public/b2b-demo.html) again, in one run:
 * `npm run b2b:shots`. Run `npx vite build` first: it opens the app from dist/.
 *
 * One file per slide, public/b2b-demo/<key>.jpg, 1500 × 1000. The keys are the slides'
 * own, so a slide with no picture (or a picture with no slide) fails the run.
 *
 * Two browsers work side by side. The first follows the application review as the guided
 * tour replays it, which changes no saved data. The second runs the company: what one
 * slide saves (a limit, a buyer, an order) is there for the next.
 *
 * Every page it opens is read too: a word that left the product (WORDS) fails the run.
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const OUT = path.join(ROOT, 'public/b2b-demo')
const ADMIN = '/accounts/2000290'
const STORE = `${ADMIN}/sales_channels/torqline-demo/storefront`
const NINA = 'nina.kowalski@example.com'
const SAM = 'sam.patel@example.com'
const PO = 'DUB-1048'
/** Words the product no longer uses (call with Product, 22 December 2026). */
const WORDS = /trade accounts?\b|trade applications?\b|request info|info requested|more information needed|message to the|shop name/i

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('No build found. Run `npx vite build` first.')
  process.exit(1)
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.pdf': 'application/pdf' }
const server = http.createServer((req, res) => {
  const wanted = path.join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname))
  const file = wanted.startsWith(DIST) && fs.existsSync(wanted) && fs.statSync(wanted).isFile() ? wanted : path.join(DIST, 'index.html')
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const ORIGIN = `http://127.0.0.1:${server.address().port}`

const slides = [...fs.readFileSync(path.join(ROOT, 'public/b2b-demo.html'), 'utf8').matchAll(/^ {2}\["(\w+)",\d,/gm)].map((match) => match[1])
const taken = new Set()
const problems = []

const browser = await chromium.launch({ channel: process.env.DEMO_BROWSER_CHANNEL ?? 'chrome' })

/** A fresh browser, and the few moves both parts need. */
async function visitor() {
  const context = await browser.newContext({ viewport: { width: 1500, height: 1000 }, locale: 'en-US' })
  const page = await context.newPage()
  page.setDefaultTimeout(12_000)
  page.on('pageerror', (error) => problems.push(`${page.url()}: ${error.message}`))
  // The tour's card is for the live demo, not for a picture of the page under it.
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => {
    document.head.append(Object.assign(document.createElement('style'), { textContent: '.demo-tour { display: none !important; }' }))
  }))
  await page.goto(`${ORIGIN}/b2b-demo.html`)
  // A closed side panel stays in the page, so a button is looked for on the page itself or in the open panel.
  const panel = page.locator('.mp-drawer-wrapper.v-navigation-drawer--active, .mp-dialog.v-overlay--active')
  const button = (name) => page.locator('main').getByRole('button', { name, exact: true }).first()
  return {
    page,
    panel,
    button,
    /** Presses a button in the open panel, and waits for the panel to close. */
    async press(name) {
      await panel.getByRole('button', { name, exact: true }).click()
      await panel.waitFor({ state: 'detached' })
    },
    async open(to, ready) {
      await page.goto(ORIGIN + to)
      await page.getByText(ready).first().waitFor()
      await page.evaluate(() => document.fonts.ready)
    },
    /** Scrolls the window so `target` sits `from` px below its top; with no target, to the top of the page. */
    scroll: (target, from = 0) => (target
      ? target.evaluate((el, y) => scrollTo({ top: el.getBoundingClientRect().top + scrollY - y, behavior: 'instant' }), from)
      : page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))),
    session: (key, value) => page.evaluate(([k, v]) => sessionStorage.setItem(k, v), [key, JSON.stringify(value)]),
    async closeToasts() {
      for (const close of await page.locator('.mp-toast button[aria-label]').all()) await close.click().catch(() => {})
    },
    async choose(label, option) {
      // The list opens where the field is, so the panel has to have stopped moving.
      await page.waitForTimeout(500)
      await panel.getByLabel(label).last().click({ force: true })
      await page.getByRole('option', { name: option }).click()
    },
    async shot(key) {
      await page.mouse.move(2, 998)
      await page.waitForTimeout(600)
      // Da Vinci's drawer and the store's chat have words of their own.
      const said = WORDS.exec((await page.locator('main, header, footer, nav, .mp-drawer-wrapper.v-navigation-drawer--active, .v-overlay--active').allInnerTexts()).join('\n'))
      if (said) problems.push(`${key}: the page says "${said[0]}"`)
      if (await page.locator('main').getByRole('heading', { name: 'Conversation', exact: true }).count()) problems.push(`${key}: the page has a Conversation section`)
      await page.screenshot({ path: path.join(OUT, `${key}.jpg`), type: 'jpeg', quality: 85 })
      taken.add(key)
    },
  }
}

/** Nina applies and is approved, Greg is turned down: the guided tour's own replay, stop by stop. */
async function review() {
  const { page, panel, button, press, open, scroll, session, choose, closeToasts, shot } = await visitor()
  const stop = (step) => session('mp_demo_tour', { id: 'company', status: 'running', step, small: true, version: 4 })

  await stop(0)
  await open(`${STORE}/trade/apply`, 'Apply for a business account')
  await scroll()
  await shot('apply')
  await stop(1)
  await open(`${STORE}/trade/apply`, 'Accept the trade terms to apply.')
  await shot('validation')
  await stop(2)
  await open(`${STORE}/trade/apply`, 'Verify your email')
  await page.getByLabel('Verification code').fill('000123')
  await shot('verify')
  await stop(3)
  await open(`${STORE}/trade/applications/ta-4004`, 'In review')
  await shot('pending')

  await stop(4)
  await open(`${ADMIN}/wholesale_applications`, 'Nina Kowalski')
  await shot('queue')
  for (const row of [0, 1]) await page.locator('tbody input[type="checkbox"]').nth(row).check()
  await page.getByText('selected').first().waitFor()
  await shot('bulk')
  await button('Clear selection').click()
  await page.getByRole('link', { name: 'Nina Kowalski' }).click()
  await page.getByRole('heading', { name: 'Internal notes' }).waitFor()
  await shot('review')

  await stop(5)
  await open(`${ADMIN}/wholesale_applications/ta-4004`, 'Internal notes')
  await button('Approve').click()
  await page.getByText('Nina gets an email with the decision.').waitFor()
  await shot('decision')
  await press('Approve')
  await page.getByText('Approved by').waitFor()
  await closeToasts()
  await shot('approval')
  await stop(6)
  await open(`${STORE}/trade/applications/ta-4004`, 'Trade prices are on.')
  await shot('approved')

  await stop(7)
  await open(`${ADMIN}/wholesale_applications/ta-4005`, 'Internal notes')
  await button('Reject').click()
  await choose('Reason *', 'Could not verify the business')
  await panel.getByLabel('Internal note').fill('No business by this name at the address given.')
  await shot('reject')
  await stop(8)
  await open(`${STORE}/trade/applications/ta-4005`, 'We couldn’t approve this application.')
  await shot('rejected')
}

/** Northside runs its account: buyers, credit, an order on account, its payment, and leaving. */
async function company() {
  const { page, panel, button, press, open, scroll, session, choose, closeToasts, shot } = await visitor()
  const parent = `${ADMIN}/companies/co-ta-4004`
  const dublin = `${parent}-43017`
  const signIn = (email) => session('mp.storefront.shopper.v1', { 'torqline-demo': email })
  const setLimit = async (limit) => {
    await open(dublin, 'Credit and payment terms')
    await button('Edit').click()
    await panel.getByLabel('Credit limit (USD)').fill(String(limit))
    await press('Save')
    await page.getByText(`$${limit.toLocaleString('en-US')}.00`).first().waitFor()
    await closeToasts()
  }

  /** Saves the payment in the open panel, which then shows its details. */
  const recordPayment = async () => {
    await panel.getByRole('button', { name: 'Record payment', exact: true }).click()
    await panel.getByText('Payment details').waitFor()
  }

  await open(parent, 'Sub-companies')
  await shot('company')
  await button('Add user').click()
  await panel.getByLabel('Name *').fill('Casey Hall')
  await panel.getByLabel('Email *').fill('casey.hall@example.com')
  await shot('merchant')
  await press('Cancel')
  await button('Add sub-company').click()
  for (const [label, value] of [['Sub-company name *', 'Northside Dayton'], ['Street address *', '80 South Main Street'], ['City *', 'Dayton'], ['State or province', 'Ohio'], ['Postal code', '45402'], ['Country *', 'United States']]) await panel.getByLabel(label, { exact: true }).fill(value)
  await scroll()
  await shot('shop')
  await press('Cancel')
  await button('Edit').click()
  await panel.getByLabel('Credit limit (USD)').waitFor()
  await scroll()
  await shot('terms')
  await press('Cancel')
  await button('Record payment').click()
  await panel.getByLabel('Payment date *').waitFor()
  await scroll()
  await shot('overdue')
  await recordPayment()
  await closeToasts()
  await scroll()
  await shot('paid')
  await setLimit(400)
  await shot('low')

  await signIn(NINA)
  await open(`${STORE}/account`, 'Company orders')
  await shot('nina')
  await open(`${STORE}/account/company`, 'Locations and credit')
  await shot('team')
  await button('Add user').click()
  await panel.getByLabel('Name *').fill('Sam Patel')
  await panel.getByLabel('Email *').fill(SAM)
  await choose('Location *', 'Northside Dublin')
  await shot('add')
  await press('Add user')
  await page.getByText(SAM).first().waitFor()

  await signIn(SAM)
  await open(`${STORE}/account`, 'No orders yet')
  await shot('sam')
  await open(`${STORE}/quick-order`, 'Part number')
  await page.getByLabel(/^Quantity of/).first().fill('10')
  await page.getByText('$487.40').first().waitFor()
  await shot('quick')
  await button('Add to cart').click()
  await page.waitForTimeout(400)
  await open(`${STORE}/checkout`, 'PO number (optional)')
  await page.getByLabel('PO number (optional)').fill(PO)
  await scroll(page.getByText('Where should we send this order?'), 160)
  await shot('purchase')
  await page.getByText('Bank transfer').first().click()
  await scroll(page.getByText('$87.40 over'), 760)
  await shot('blocked')
  await setLimit(5000)
  await shot('raise')
  await open(`${STORE}/checkout`, 'PO number (optional)')
  await page.getByLabel('PO number (optional)').fill(PO)
  await page.getByText('Pay on account (Net 30)').first().click()
  await scroll(page.locator('#sf-co-payment'), 300)
  await shot('ready')
  await button('Place order').click()
  await page.getByText('Order placed').first().waitFor({ timeout: 20_000 })
  await page.waitForTimeout(600)
  await shot('receipt')
  const due = /Due (\S+(?: \d+, \d+)?)/.exec(await page.locator('body').innerText())?.[1]

  await signIn(NINA)
  await open(`${STORE}/account?orders=company&po=${PO}`, 'Placed by Sam Patel')
  await scroll(page.getByLabel('Search by PO number'), 420)
  await shot('orders')
  await page.getByRole('link', { name: 'View order' }).first().click()
  await page.getByText('Placed by Sam Patel').first().waitFor()
  await scroll()
  await shot('order')

  await open(`${ADMIN}/b2b/invoices`, 'Trade orders placed on account')
  await page.getByPlaceholder('Search invoice, company, order or PO').fill(PO)
  await page.locator('tbody').getByText(PO).waitFor()
  await shot('ledger')
  await button('Record payment').click()
  await panel.getByLabel('Payment date *').waitFor()
  await shot('payment')
  await recordPayment()

  await open(`${STORE}/account/company`, 'Locations and credit')
  await shot('replenished')
  await button('Remove Sam Patel').click()
  await page.getByText('Remove Sam Patel?').waitFor()
  await shot('remove')
  await press('Remove')
  await page.getByText(SAM).first().waitFor({ state: 'detached' })
  await open(`${STORE}/account?orders=company&po=${PO}`, 'Placed by Sam Patel')
  await scroll(page.getByLabel('Search by PO number'), 260)
  await shot('history')
  await open(parent, 'Sub-companies')
  await page.locator('main').getByRole('button', { name: /^Remove/ }).first().click()
  await panel.getByText('Revoke admin access').waitFor()
  await shot('succession')
  return due
}

const [first, second] = await Promise.allSettled([review(), company()])
for (const part of [first, second]) if (part.status === 'rejected') problems.push(part.reason.stack)
const due = second.value
await browser.close()
server.close()

for (const key of slides) if (!taken.has(key)) problems.push(`${key}: the slide has no new picture`)
for (const file of fs.readdirSync(OUT)) if (!slides.includes(path.parse(file).name)) problems.push(`${file}: no slide shows it`)
console.log(`${taken.size} of ${slides.length} pictures. The order on account is due ${due ?? '?'}: the "receipt" slide names that date.`)
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
