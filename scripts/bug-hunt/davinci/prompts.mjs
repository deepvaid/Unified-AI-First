/**
 * Asks Da Vinci everything in tests/davinci/promptSet.ts, in the running app, and checks the whole answer:
 * what answered, the dates and figures, the page offered, what is said and what must not be.
 *   --on=drawer | full | voice   where the conversation is held (default drawer)
 *   --only=business              prompts whose id has that text (or a list: --only=way-02,way-04)
 *   --take=1                     another asking of the advisor's questions
 * Each result is written with the full answer beside it, to be read by a person as well.
 */
import { arg } from '../lib.mjs'
import { PROMPTS } from '../../../tests/davinci/promptSet.ts'
import { MAIN, SURFACES, ask, keep, laneOf, launch, newChat, openPage, pathFor, pool, visit, wordsOf } from './lib.mjs'
import { factsOf, madeUp, revenueOf } from './facts.mjs'

const surface = arg('on', 'drawer')
const only = arg('only', '').split(',')
const take = Number(arg('take', 0))
// What a bare "orders" means depends on the dashboard being on screen, which only the drawer can be beside.
const asked = PROMPTS.filter((p) => only.some((part) => p.id.includes(part)) && (surface === 'drawer' || !p.onDashboard))
const pageFor = (p) => {
  const where = surface === 'drawer' ? (p.onDashboard ? 'dashboard' : 'page') : SURFACES[surface].where
  return pathFor[where](p.account ?? MAIN)
}
const partsOf = (answers) => answers.flatMap((m) => m.componentData ?? [])
const cardsOf = (answers) => partsOf(answers).flatMap((c) => c.props.cards ?? [])
/** The words, or the number on its own: 8 is not said by "168 orders". */
const says = (text, value) => (/^[\d,.]+$/.test(value) ? new RegExp(`(?<![\\d,.])${value.replace('.', '\\.')}(?![\\d,]*\\d)`).test(text) : text.toLowerCase().includes(value.toLowerCase()))
const flat = (text) => text.replace(/\s+/g, ' ')

function wrong(prompt, { answers, shown }, facts, given) {
  const { expect } = prompt
  const problems = []
  const text = wordsOf(answers)
  const lane = laneOf(answers)
  const lanes = [expect.lane].flat()
  const offers = cardsOf(answers).some((c) => c.type === 'place')
  // A page asked for in other words comes from the advisor, with the button to it.
  // Asked for the page on screen, it says so and offers no button.
  const here = /^You are on /.test(answers.at(-1)?.text ?? '')
  const fits = here || lanes.includes(lane) || (lane === 'advisor' && lanes.includes('place') && offers)
  if (!lanes.includes('slot') && !lanes.includes('goodbye') && !fits) problems.push(`answered by ${lane}, not ${lanes.join(' or ')}`)
  // A page is offered by a place card, or by the button of the advisor's takeaway.
  const places = cardsOf(answers).flatMap((c) => (c.type === 'place' ? c.props.places.map((p) => p.id) : c.props.placeId ?? []))
  if (expect.place && !here) {
    const allowed = [expect.place].flat()
    if (!places.length) problems.push('offers no page')
    else if (!places.every((id) => allowed.includes(id))) problems.push(`offers ${places.join(' and ')}`)
  }
  const metric = partsOf(answers).find((c) => c.type === 'widgetDraftSet')?.props.drafts[0]?.metricId
  if (metric && expect.metric && metric !== expect.metric) problems.push(`draws ${metric}`)
  if (expect.days) {
    const right = revenueOf(facts, expect.days)
    if (!text.includes(right.revenue)) problems.push(`does not say ${right.revenue}`)
    else if (!text.includes(right.orders)) problems.push(`does not say ${right.orders} orders`)
  }
  for (const pattern of expect.says ?? []) if (!pattern.test(text)) problems.push(`does not say ${pattern}`)
  for (const pattern of expect.never ?? []) if (pattern.test(text)) problems.push(`says ${pattern.exec(text)[0]}`)
  for (const name of expect.facts ?? []) {
    for (const value of facts[name] ?? []) if (!says(text, value)) problems.push(`${name}: does not say ${value}`)
  }
  if (given && lane === 'advisor') for (const figure of madeUp(`${answers.map((m) => m.text).join('\n')} ${given.speech ?? ''}`, given.known)) problems.push(`figure not in the facts: ${figure}`)
  if (!shown.trim()) problems.push('nothing is shown')
  else for (const m of answers) if (m.text && !/drafted for/.test(m.text) && !flat(shown).includes(flat(m.text).slice(0, 40))) problems.push(`not on screen: ${m.text.slice(0, 40)}`)
  return problems
}

const groups = Object.values(Object.groupBy(asked, pageFor)).flatMap((group) => {
  const parts = Math.min(4, Math.ceil(group.length / 8))
  return Array.from({ length: parts }, (_, part) => group.filter((__, at) => at % parts === part))
})

const browser = await launch()
const results = []
const started = Date.now()
await pool(groups, 4, async (group) => {
  const page = await openPage(browser, { account: group[0].account ?? MAIN, behave: { seconds: 0.05, take } })
  let given = null
  page.on('request', (r) => {
    if (!r.url().endsWith('/api/gemini')) return
    const { context, text, history } = r.postDataJSON()
    given = { known: [context, text, ...(history ?? []).map((h) => h.text)].join('\n') }
  })
  page.on('response', async (r) => {
    if (r.url().endsWith('/api/gemini') && given) given.speech = (await r.json().catch(() => ({}))).speech
  })
  const begin = async () => {
    await visit(page, pageFor(group[0]))
    await SURFACES[surface].open(page)
  }
  await begin()
  const facts = await factsOf(page)
  for (const prompt of group) {
    page.heard.length = 0
    let problems
    let answer
    try {
      for (const line of prompt.after ?? []) await ask(page, surface, line)
      given = null
      answer = await ask(page, surface, prompt.say)
      problems = wrong(prompt, answer, facts, given)
    } catch (error) {
      problems = [`the check failed: ${error.message.split('\n')[0]}`]
    }
    problems.push(...page.heard.map((line) => `console: ${line}`))
    const cards = answer ? [...partsOf(answer.answers).map((c) => c.type), ...cardsOf(answer.answers).map((c) => [c.type, c.props.headline ?? c.props.title ?? c.props.name ?? c.props.places?.map((p) => p.label).join('/'), c.props.actionLabel].filter(Boolean).join(': '))] : []
    results.push({ id: prompt.id, after: prompt.after, say: prompt.say.slice(0, 200), problems, lane: answer && laneOf(answer.answers), answer: answer?.answers.map((m) => m.text), speech: given?.speech, cards })
    await newChat(page, surface).catch(begin)
  }
  await page.context().close()
})
await browser.close()
results.sort((a, b) => a.id.localeCompare(b.id))
keep(`prompts-${surface}${take ? `-take${take}` : ''}`, results)
const bad = results.filter((r) => r.problems.length)
console.log(`${surface}: ${results.length} asked in ${Math.round((Date.now() - started) / 1000)}s, ${bad.length} to look at`)
for (const r of bad) console.log(`  ${r.id} "${r.say.slice(0, 60)}": ${r.problems.join('; ').slice(0, 220)}`)
