// The routing part of the prompt set (promptSet.ts): which lane answers, for which dates, with which page,
// tour or metric. The whole answer is checked in the running app by scripts/bug-hunt/davinci/prompts.mjs.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isSignOff } from '../../src/davinci/phrases.ts'
import { routePrompt, type RouteDecision } from '../../src/davinci/promptRouting.ts'
import { revenuePeriod } from '../../src/davinci/revenuePeriod.ts'
import { isoDate } from '../../src/segments/describedDates.ts'
import { getDateWindow } from '../../src/stores/dashboards/period.ts'
import { ctx } from './fixtures.ts'
import { PROMPTS, PROMPT_NOW, type ExpectedLane, type Prompt } from './promptSet.ts'

/** Requests that are still misread. Fixing one means taking it off this list: the test fails until it is. */
const OPEN = new Set<string>([])

/**
 * Requests the rules cannot read: a misspelt key word. They go to the advisor,
 * which writes them out as one Da Vinci can answer itself (`request` in src/server/gemini.ts).
 */
const WRITTEN_OUT = new Set(['messy-01', 'messy-08', 'messy-09', 'messy-12', 'messy-13', 'messy-14'])

const laneOf = (decision: RouteDecision): ExpectedLane => {
  switch (decision.lane) {
    case 'intent': return decision.intent
    case 'navigate': return 'place'
    case 'gemini':
    case 'widget-hint': return 'advisor'
    default: return decision.lane
  }
}

/** What is wrong with how the prompt is read, or null. */
function misread({ say: said, names, onDashboard, account, expect }: Prompt): string | null {
  const say = names ? said.replace(names, `“${names}”`) : said
  if (account) return null // what the account's plan has is the app's to say
  const lanes = [expect.lane].flat()
  if (lanes.includes('goodbye')) return isSignOff(say) ? null : 'not heard as a goodbye'
  const decision = routePrompt(say, ctx({ onDashboard: !!onDashboard }))
  const lane = laneOf(decision)
  if (!lanes.includes(lane)) return `answered by ${lane}, not ${lanes.join(' or ')}`
  if (decision.lane === 'navigate' && expect.place) {
    const allowed = [expect.place].flat()
    if (!decision.places.every((id) => allowed.includes(id))) return `leads to ${decision.places.join(' and ')}`
  }
  if (decision.lane === 'tour' && expect.tour !== undefined && decision.tour !== expect.tour) return `offers the tour ${decision.tour}`
  if (decision.lane === 'widget' && expect.metric && decision.resolution.metric.id !== expect.metric) return `draws ${decision.resolution.metric.id}`
  if (lane === 'revenue' && expect.days) {
    const { filters } = revenuePeriod(say, PROMPT_NOW)
    const window = getDateWindow(filters, PROMPT_NOW)
    const days = [isoDate(window.currentStart), isoDate(window.currentEnd)]
    if (days.join() !== expect.days.join()) return `counts ${days.join(' to ')}`
  }
  return null
}

// A follow-up is read with what came before it, which only the app holds.
const alone = PROMPTS.filter((prompt) => !prompt.after)

for (const prompt of alone) {
  test(`${prompt.id}: ${prompt.say.slice(0, 80)}`, () => {
    const wrong = misread(prompt)
    if (WRITTEN_OUT.has(prompt.id)) assert.match(wrong ?? '', /^answered by advisor/)
    else if (OPEN.has(prompt.id)) assert.ok(wrong, 'read as it should be: take it off the OPEN list')
    else assert.equal(wrong, null)
  })
}
