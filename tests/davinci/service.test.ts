import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answerJob, jobAsked, maybeJobAsked, withoutInvented } from '../../src/davinci/jobs/ask.ts'
import { ticketAsked, type TicketAsk, type TicketFilter, type TicketsNamed } from '../../src/davinci/jobs/tickets.ts'
import { followOn, splitRequests } from '../../src/davinci/followOn.ts'
import { ctx } from './fixtures.ts'
import { SERVICE_SENTENCES } from './serviceSentences.ts'

const NOW = new Date(2026, 11, 28, 11)

/** A request as the sentences write it. */
function reading(ask: TicketAsk): string {
  const filter = (f: TicketFilter) => [f.status?.join('|'), f.priority?.join('|'), f.agent === undefined ? '' : `agent:${f.agent || '-'}`, f.from && `from:${f.from}`, f.about && `about:${f.about}`, f.late && 'late', f.answered && 'solved', f.unread && 'unread', f.older && `older:${f.older}`].filter(Boolean).join(' ')
  const which = (named: TicketsNamed | null): string => {
    if (!named) return '-'
    if (named.by === 'numbers') return `[${named.numbers.map((n) => `#${n}`).join(' ')}]`
    if (named.by === 'shown') return named.several ? '[these]' : '[this]'
    if (!named.one) return `[${filter(named.filter) || 'all'}]`
    const { from, ...rest } = named.filter
    return `[${[named.one === true ? '' : named.one, filter(rest), from && `from ${from}`].filter(Boolean).join(' ')}]`
  }
  if (ask.job === 'sum-up-ticket') return `sum ${which(ask.which)}`
  if (ask.job === 'list-tickets') return `list ${which(ask.which)}${ask.count ? ' count' : ''}`
  if (ask.job === 'reply-ticket') return `reply ${which(ask.which)}${ask.message ? ` saying [${ask.message}]` : ''}${ask.adds ? ` adding [${ask.adds}]` : ''}${ask.style ? ` style: ${ask.style}` : ''}${ask.isAbout ? ' about-them' : ''}${ask.isNote ? ' note' : ''}${ask.sends ? ' sends' : ''}${ask.unclear ? ` unclear: ${ask.unclear}` : ''}`
  const { agent, status, priority } = ask.to
  return `change ${which(ask.which)}${agent === undefined ? (ask.needsAgent ? ' agent=?' : '') : ` agent=${agent || '-'}`}${status ? ` status=${status}` : ''}${priority ? ` priority=${priority}` : ''}${ask.unclear ? ` unclear: ${ask.unclear}` : ''}`
}
const read = (said: string): string => {
  const found = ticketAsked(said)
  return found ? `${found.sure ? '' : 'maybe '}${reading(found.ask)}` : ''
}

for (const [group, sentences] of Object.entries(SERVICE_SENTENCES)) {
  test(`${group}: ${sentences.length} ways to say it`, () => {
    const wrong = sentences.map(([said, expected]) => [said, expected, read(said)] as const).filter(([, expected, got]) => got !== expected)
    assert.deepEqual(wrong.map(([said, expected, got]) => `${said} → ${got || '(none)'}, not ${expected || '(none)'}`), [])
  })
}
