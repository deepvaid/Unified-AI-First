import { test } from 'node:test'
import assert from 'node:assert/strict'
import { businessAsked, type BusinessAsk } from '../../src/davinci/jobs/business.ts'
import type { SubscriptionNamed } from '../../src/davinci/jobs/subscriptions.ts'
import { BUSINESS_SENTENCES } from './businessSentences.ts'

const NOW = new Date(2026, 11, 28, 11)

/** A request as the sentences write it. */
function reading(ask: BusinessAsk): string {
  const who = (named: SubscriptionNamed | null) => (!named ? '-' : named.by === 'number' ? `[${named.number}]` : named.by === 'shown' ? '[this]' : `[${named.name}]`)
  switch (ask.job) {
    case 'find-subscription': return `show ${who(ask.who)}`
    case 'open-subscription': return `open ${ask.start} ${who(ask.who)}${ask.unclear ? ` beside: ${ask.unclear}` : ''}`
    case 'change-subscription': return `${ask.what} ${who(ask.who)}${ask.what !== 'move' ? '' : ask.to ? ` to ${ask.to}` : ask.by !== undefined ? ` by ${ask.by}` : ask.months !== undefined ? ` by ${ask.months} months` : ' to ?'}${ask.later ? ` later: ${ask.later}` : ''}${ask.unclear ? ` unclear: ${ask.unclear}` : ''}`
    case 'list-subscriptions': return `subs [${[ask.filter.status, ask.filter.due && `${ask.filter.due.from}..${ask.filter.due.to}`, ask.filter.of && `of ${ask.filter.of}`].filter(Boolean).join(' ') || 'all'}]${ask.count ? ' count' : ''}`
    case 'list-applications': return `applications [${ask.status}]${ask.count ? ' count' : ''}${ask.all ? ' all' : ''}`
    case 'find-application': return `application [${ask.end ?? ask.which}]${ask.decide ? ` ${ask.decide}` : ''}`
    case 'list-invoices': return `invoices [${[ask.state, ask.company && `of ${ask.company}`].filter(Boolean).join(' ')}]${ask.count ? ' count' : ''}`
    case 'find-invoice': return `invoice [${ask.number}${ask.company ? ` of ${ask.company}` : ''}]${ask.pays ? ' pay' : ''}${ask.unclear ? ` beside: ${ask.unclear}` : ''}`
    case 'invite-user': return `invite [${ask.emails.join(' ')}]${ask.name ? ` ${ask.name}` : ''}${ask.role ? ` as ${ask.role}` : ''}`
  }
}
const read = (said: string): string => {
  const found = businessAsked(said, NOW)
  return found ? `${found.sure ? '' : 'maybe '}${reading(found.ask)}` : ''
}

for (const [group, sentences] of Object.entries(BUSINESS_SENTENCES)) {
  test(`${group}: ${sentences.length} ways to say it`, () => {
    const wrong = sentences.map(([said, expected]) => [said, expected, read(said)] as const).filter(([, expected, got]) => got !== expected)
    assert.deepEqual(wrong.map(([said, expected, got]) => `${said} → ${got || '(none)'}, not ${expected || '(none)'}`), [])
  })
}
