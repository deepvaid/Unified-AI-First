/**
 * Every figure Da Vinci is given and says, beside the figure the page itself shows: revenue, orders, stock,
 * contacts, campaigns and journeys, for three accounts, near midnight and in three time zones.
 *   --control   changes one contact and one order in the page first: the check must find both
 */
import { arg } from '../lib.mjs'
import { PROMPT_NOW } from '../../../tests/davinci/promptSet.ts'
import { ask, keep, launch, openPage, pathFor, pool, store, SURFACES, visit } from './lib.mjs'

const number = (text) => (text === undefined ? null : Number(String(text).replace(/[$,]/g, '')))
/** Where each figure is on its page, and where it is in what Da Vinci is told. */
const FIGURES = {
  'revenue, last 30 days': ['sales', /GROSS ORDER VALUE[^$]*(\$[\d,]+)/, /last 30 days (\$[\d,]+)/],
  'orders, last 30 days': ['sales', /ORDERS \| vs\. prior 30 days \| ([\d,]+)/, /last 30 days \$[\d,]+ across ([\d,]+)/],
  'orders to send': ['orders', /Not Fulfilled \| ([\d,]+)/, /([\d,]+) awaiting fulfilment/],
  products: ['products', /of ([\d,]+) products/, /Catalog: ([\d,]+) products/],
  contacts: ['contacts', /([\d,]+) total contacts/, /Contacts: ([\d,]+) total/],
  subscribed: ['contacts', /([\d,]+) subscribed/, /total, ([\d,]+) subscribed/],
  segments: ['segments', /([\d,]+) segments/, /subscribed; ([\d,]+) segments/],
  'active journeys': ['journeys', /([\d,]+) active/, /Journeys: ([\d,]+) active/],
  'campaigns sent': ['campaigns', /\| SENT \| ([\d,]+)/, /open rate \(([\d,]+) sent\)/],
  'average open rate': ['campaigns', /AVG\. OPEN RATE \| ([\d.]+)%/, /sent\): ([\d.]+)%/],
}
const PAGES = {
  sales: (a) => `/accounts/${a}/analytics/sales_summary`, orders: (a) => `/commerce/${a}/orders`, products: (a) => `/commerce/${a}/products`,
 contacts: (a) => `/accounts/${a}/contacts`, segments: (a) => `/accounts/${a}/segments`,
  journeys: (a) => `/accounts/${a}/journeys`, campaigns: (a) => `/accounts/${a}/campaigns`,
}
const late = new Date(PROMPT_NOW)
late.setHours(23, 58)
const RUNS = [
  { name: 'main account', account: '2000290' },
  { name: 'demo store account', account: '2000291' },
  { name: 'account without service', account: '2000293' },
  { name: 'Los Angeles, two minutes to midnight', account: '2000290', timezoneId: 'America/Los_Angeles', now: new Date('2026-12-25T07:58:00Z') },
  { name: 'Stockholm, just after midnight', account: '2000290', timezoneId: 'Europe/Stockholm', now: new Date('2026-12-24T23:02:00Z') },
  { name: 'Sydney', account: '2000290', timezoneId: 'Australia/Sydney', now: new Date('2026-12-24T03:00:00Z') },
]

const browser = await launch()
const found = []
let compared = 0
const started = Date.now()
await pool(RUNS.slice(0, Number(arg('runs', RUNS.length))), 3, async (run) => {
  const page = await openPage(browser, { ...run, behave: { gemini: 'say', answer: { reply: 'Noted.', speech: 'Noted.' }, seconds: 0.05 } })
  const wrong = (what, told, shown) => { if (told === null || told !== shown) found.push({ run: run.name, what, 'Da Vinci': told, page: shown }) }
  let told = ''
  page.on('request', (r) => { if (r.url().endsWith('/api/gemini')) told = r.postDataJSON().context })
  await visit(page, pathFor.page(run.account))
  await SURFACES.drawer.open(page)
  if (process.argv.includes('--control')) {
    await store(page, 'contacts', (s) => { s.contacts.pop() })
    await store(page, 'commerce', (s) => { s.orders[0].total = String(Number(s.orders[0].total) + 5000) })
  }
  await ask(page, 'drawer', 'How do I grow my business?')
  const said = (await ask(page, 'drawer', "How's revenue this week?")).answers.at(-1)
  const kpis = said.componentData?.flatMap((c) => c.props.cards ?? []).find((c) => c.type === 'kpis')?.props.kpis ?? []
  const week = /last 7 days (\$[\d,]+) across ([\d,]+)/.exec(told) ?? []
  wrong('revenue this week: the card and what the advisor is told', number(kpis[0]?.value), number(week[1]))
  wrong('orders this week: the card and what the advisor is told', number(kpis[1]?.value), number(week[2]))
  // "What needs my attention?": each count beside the list its row opens.
  const today = (await ask(page, 'drawer', 'What needs my attention today?')).answers.at(-1).componentData?.flatMap((c) => c.props.cards ?? []).find((c) => c.type === 'today')?.props.rows ?? []
  // A product's price and stock: what the card says, beside the product's own rows on two pages.
  const glide = (await ask(page, 'drawer', 'How many Glide 350 do we have in stock?')).answers.at(-1).componentData?.flatMap((c) => c.props.cards ?? []).find((c) => c.type === 'job')?.props.rows
  // Two campaigns side by side, a tag and a file: the card beside the report, the Segments page and the Contacts page.
  const cardOf = async (said) => (await ask(page, 'drawer', said)).answers.at(-1).componentData?.flatMap((c) => c.props.cards ?? []).find((c) => c.type === 'job')?.props
  const pair = (await cardOf('Compare my last two campaigns'))?.compare
  const tagged = (await cardOf('Tag my VIPs as Gold'))?.rows
  const lapsed = (await cardOf('Export my lapsed buyers'))?.figure
  const everyone = (await cardOf('Export my contacts'))?.figure
  // The tickets that wait, and those of one status, beside the page's own tabs.
  const answerTo = async (question) => (await ask(page, 'drawer', question)).answers.at(-1).text
  const tickets = { 'waiting for an answer': [await answerTo('Which tickets are waiting for an answer?'), ['New', 'Open']], pending: [await answerTo('Which tickets are pending?'), ['Pending']], closed: [await answerTo('Which tickets are closed?'), ['Closed']] }
  // What waits and what is owed, beside the tabs of their pages.
  const counts = { applications: await answerTo('Any applications waiting?'), overdue: await answerTo('Any overdue invoices?'), paused: await answerTo('Which subscriptions are paused?'), failed: await answerTo('Which renewals failed?'), all: await answerTo('How many subscriptions do we have?') }
  const texts = {}
  for (const [what, [where, onPage, inFacts]] of Object.entries(FIGURES)) {
    if (!(where in texts)) {
      await visit(page, PAGES[where](run.account))
      // A page the account's plan lacks sends the visitor elsewhere: there is no figure to compare.
      texts[where] = page.url().includes(PAGES[where](run.account)) ? await page.locator('main').innerText().then((t) => t.replace(/\s*\n\s*/g, ' | ')) : null
      if (texts[where] && !onPage.test(texts[where])) { await page.waitForTimeout(1500); texts[where] = (await page.locator('main').innerText()).replace(/\s*\n\s*/g, ' | ') }
    }
    if (!texts[where]) continue
    const shown = number(onPage.exec(texts[where])?.[1])
    const fact = number(inFacts.exec(told)?.[1])
    compared++
    wrong(what, fact, what === 'average open rate' && shown !== null ? Math.round(shown) : shown)
  }
  for (const { count, label, placeId, show, query, ask: question } of today) {
    if (question) continue // low stock is answered in the conversation, and checked with the products
    await visit(page, `${placeId === 'service/tickets' ? `/service/${run.account}/tickets` : `/commerce/${run.account}/orders`}?${query ?? `show=${show}`}`)
    await page.waitForTimeout(400)
    const text = (await page.locator('main').innerText()).replace(/\s*\n\s*/g, ' | ')
    const at = (pattern) => number(pattern.exec(text)?.[1])
    compared++
    // Tickets counts each of its statuses, Sales Orders the rows it lists.
    wrong(`today: ${label}`, count, placeId === 'service/tickets' ? at(/\| New \| ([\d,]+)/) + at(/\| Open \| ([\d,]+)/) : at(/([\d,]+) records?\b/i))
  }
  if (/^There (?:are|is)/.test(tickets['waiting for an answer'][0])) {
    await visit(page, `/service/${run.account}/tickets`)
    await page.waitForTimeout(400)
    const text = (await page.locator('main').innerText()).replace(/\s*\n\s*/g, ' | ')
    for (const [what, [answer, statuses]] of Object.entries(tickets)) {
      compared++
      wrong(`tickets ${what}`, number(/There (?:are|is) ([\d,]+)/.exec(answer)?.[1]), statuses.reduce((sum, status) => sum + number(new RegExp(`\\| ${status} \\| ([\\d,]+)`).exec(text)?.[1]), 0))
    }
  }
  for (const [what, path, tab] of [['applications', `/accounts/${run.account}/wholesale_applications`, 'Pending'], ['overdue', `/accounts/${run.account}/b2b/invoices`, 'Overdue'], ['paused', `/commerce/${run.account}/subscriptions/subscribers`, 'Paused'], ['failed', `/commerce/${run.account}/subscriptions/subscribers`, 'Failed renewals'], ['all', `/commerce/${run.account}/subscriptions/subscribers`, 'All']]) {
    const told = /(\d+) (?:applications?|invoices?|subscriptions?)/.exec(counts[what])?.[1] ?? (/^(?:No|There are no|Nobody)\b/i.test(counts[what]) ? '0' : null)
    if (told === null) continue // the page is not in this account's plan
    await visit(page, path)
    await page.waitForTimeout(400)
    const text = (await page.locator('main').innerText()).replace(/\s*\n\s*/g, ' | ')
    compared++
    wrong(`${what}: ${counts[what].slice(0, 60)}`, number(told), number(new RegExp(`\\| ${tab} \\| ([\\d,]+)`).exec(` | ${text}`)?.[1] ?? '0'))
  }
  const rowOf = async (where) => {
    await visit(page, `/commerce/${run.account}/${where}`)
    await page.locator('main').getByPlaceholder(/search/i).first().fill('Glide 350')
    await page.waitForTimeout(700)
    return (await page.locator('main tbody tr', { hasText: 'Boltline Glide 350' }).first().innerText()).replace(/\s*\n\s*/g, ' | ')
  }
  if (glide) {
    const told = Object.fromEntries(glide.map(({ label, value }) => [label, number(value)]))
    compared += 3
    wrong('Glide 350: in stock', told['In stock'], number(/SKU-10003\D+([\d,]+)/.exec(await rowOf('inventory'))?.[1]))
    wrong('Glide 350: price', told.Price, number(/\$([\d,.]+)/.exec(await rowOf('products'))?.[1]))
    wrong('Glide 350: its places together', Object.entries(told).reduce((sum, [label, count]) => (/^(?:Price|In stock)$/.test(label) ? sum : sum + count), 0), told['In stock'])
  }
  for (const [nth, { act }] of (pair?.columns ?? []).entries()) {
    await visit(page, `/accounts/${run.account}/campaigns/${act.params.id}/report`)
    await page.waitForTimeout(900)
    const report = await page.locator('main').innerText()
    for (const { label, values } of pair.rows.filter((row) => ['Sent', 'Opened', 'Clicked', 'Revenue'].includes(row.label))) {
      compared++
      wrong(`report ${act.params.id}: ${label}`, values[nth], report.includes(values[nth]) ? values[nth] : 'another figure')
    }
  }
  const segmentRow = async (name) => {
    await visit(page, `/accounts/${run.account}/segments`)
    await page.locator('main').getByPlaceholder(/search/i).first().fill(name)
    await page.waitForTimeout(700)
    return (await page.locator('main tbody tr', { hasText: name }).first().innerText()).replace(/\s*\n\s*/g, ' | ')
  }
  if (tagged) { compared++; wrong('tag my VIPs', number(tagged.find(({ label }) => label === 'Contacts').value), number(/([\d,]{3,})/.exec((await segmentRow('VIP Members')).replace(/VIP Members/, ''))?.[1])) }
  if (lapsed) { compared++; wrong('export my lapsed buyers', number(lapsed.value), number(/([\d,]{3,})/.exec((await segmentRow('Lapsed 90 Days')).replace(/Lapsed 90 Days/, ''))?.[1])) }
  if (everyone) { compared++; wrong('export my contacts', number(everyone.value), number(/([\d,]+) total contacts/.exec(texts.contacts ?? '')?.[1])) }
  for (const line of page.heard) found.push({ run: run.name, what: 'console', page: line })
  await page.context().close()
})
await browser.close()
keep('figures', found)
console.log(`figures: ${compared} compared in ${Math.round((Date.now() - started) / 1000)}s, ${found.length} to look at`)
for (const f of found) console.log(`  ${f.run}: ${f.what}: Da Vinci ${f['Da Vinci']}, page ${f.page}`)
