import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  HISTORY_LIMITS,
  MESSAGE_TEXT_MAX,
  SHARED_HISTORY_KEY,
  adoptShared,
  buildRecord,
  fitToBudget,
  groupConversations,
  historyKey,
  isQuotaError,
  parseHistory,
  persistList,
  settle,
  subtitleFor,
  titleFrom,
  upsert,
  type HistoryConversation,
} from '../../src/davinci/history.ts'
import type { ChatMessage } from '../../src/stores/useCopilot.ts'

const NOW = new Date(2026, 8, 29, 15, 0, 0).getTime() // 29 Sep 2026, local
const HOUR = 3_600_000
const DAY = 24 * HOUR
const KEY = historyKey('2000290')

const user = (id: string, text: string): ChatMessage => ({ id, role: 'user', text })
const bot = (id: string, text: string, componentData?: ChatMessage['componentData']): ChatMessage => ({ id, role: 'assistant', text, componentData })

const draftSet = (added: Array<{ widgetId: string } | null> = []): NonNullable<ChatMessage['componentData']>[number] => ({
  type: 'widgetDraftSet',
  props: {
    drafts: [{ type: 'kpi', title: 'Orders', dataSource: 'commerce', metricId: 'commerce_orders', dashboardId: 'd1' }],
    rationale: 'why',
    conversationId: 'c1',
    added: added.map((entry) => (entry ? { title: 'Orders', dashboardName: 'Overview', widgetId: entry.widgetId, dashboardId: 'd1', accountId: 'a1' } : null)),
  } as never,
})

const record = (over: Partial<HistoryConversation> & { id: string }): HistoryConversation => ({
  title: 'Show revenue',
  icon: 'sparkles',
  createdAt: NOW - HOUR,
  updatedAt: NOW - HOUR,
  draftedCount: 0,
  addedCount: 0,
  questions: 1,
  messages: [user('u1', 'Show revenue')],
  ...over,
})

test('nothing is recorded until the merchant has said something', () => {
  assert.equal(buildRecord('c1', [], undefined, NOW), null)
  assert.equal(buildRecord('c1', [bot('a1', 'Hi, I am Da Vinci')], undefined, NOW), null)
})

test('a conversation that never drafted a widget is still recorded, titled by its first question', () => {
  const built = buildRecord('c1', [user('u1', "How's revenue this week?"), bot('a1', 'Revenue is up 8%.')], undefined, NOW)
  assert.ok(built)
  assert.equal(built.id, 'c1')
  assert.equal(built.title, "How's revenue this week?")
  assert.equal(built.icon, 'shopping-cart')
  assert.equal(built.draftedCount, 0)
  assert.equal(subtitleFor(built), '1 question')
})

test('titles are one short line', () => {
  assert.equal(titleFrom([user('u1', 'Show   me\n revenue')]), 'Show me revenue')
  const long = titleFrom([user('u1', 'x'.repeat(200))])
  assert.equal(long.length, 60)
  assert.ok(long.endsWith('…'))
})

test('drafted and added widgets are counted from the transcript', () => {
  const thread = [user('u1', 'Show orders'), bot('a1', 'Drafted', [draftSet([null])]), user('u2', 'Add it'), bot('a2', 'Added', [draftSet([{ widgetId: 'w1' }])])]
  const built = buildRecord('c1', thread, undefined, NOW)!
  assert.equal(built.draftedCount, 2)
  assert.equal(built.addedCount, 1)
  assert.equal(subtitleFor(built), '1 widget added')
  assert.equal(subtitleFor({ ...built, addedCount: 0 }), '2 widgets drafted')
})

test('a saved chat chart counts as an added widget', () => {
  const chart = { type: 'chart', props: { labels: [], series: [], savedTo: { widgetId: 'w1' } } }
  const thread = [user('u1', 'Revenue'), bot('a1', 'Here', [{ type: 'intentCards', props: { cards: [chart] } } as never])]
  assert.equal(buildRecord('c1', thread, undefined, NOW)!.addedCount, 1)
})

test('only the newest 40 messages are kept, and the title survives the cut', () => {
  const thread: ChatMessage[] = []
  for (let i = 0; i < 30; i += 1) thread.push(user(`u${i}`, i === 0 ? 'The very first question' : `q${i}`), bot(`a${i}`, `answer ${i}`))
  const built = buildRecord('c1', thread, undefined, NOW)!
  assert.equal(built.messages.length, HISTORY_LIMITS.messages)
  assert.equal(built.messages.at(-1)?.text, 'answer 29')
  assert.equal(built.title, 'The very first question')
  // Continuing a restored (capped) conversation keeps the title it was recorded with.
  const continued = buildRecord('c1', [...built.messages, user('u30', 'one more')], built, NOW + 1)!
  assert.equal(continued.title, 'The very first question')
})

test('counts never go backwards when a capped transcript is continued', () => {
  const first = buildRecord('c1', [user('u1', 'Orders'), bot('a1', 'Drafted', [draftSet([{ widgetId: 'w1' }])])], undefined, NOW)!
  const continued = buildRecord('c1', [user('u9', 'Anything else?'), bot('a9', 'No.')], first, NOW + 1)!
  assert.equal(continued.draftedCount, 1)
  assert.equal(continued.addedCount, 1)
  assert.equal(continued.questions, 1)
})

test('guided-flow cards are not kept: their buttons would act on a session that has moved on', () => {
  const setup = { type: 'setupOnboarding', props: { kind: 'goal', title: 'Pick a goal', step: 1, totalSteps: 3 } }
  const thread = [user('u1', 'Help me set up'), bot('a1', 'Pick a goal', [setup as never]), bot('a2', 'Two more', [draftSet(), setup as never])]
  const built = buildRecord('c1', thread, undefined, NOW)!
  assert.equal(built.messages[1]?.componentData, undefined)
  assert.equal(built.messages[1]?.text, 'Pick a goal')
  assert.deepEqual(built.messages[2]?.componentData?.map((component) => component.type), ['widgetDraftSet'])
})

test('a record is a snapshot: later changes to the live thread do not leak into it', () => {
  const live = [user('u1', 'Orders'), bot('a1', 'Drafted', [draftSet([null])])]
  const first = buildRecord('c1', live, undefined, NOW)!
  ;(live[1]!.componentData![0]!.props as { added: unknown[] }).added = [{ widgetId: 'w1' }]
  assert.equal((first.messages[1]!.componentData![0]!.props as { added: unknown[] }).added[0], null)
  // …and the change is noticed the next time it is built.
  const second = buildRecord('c1', live, first, NOW + 5)!
  assert.notEqual(second, first)
  assert.equal(second.updatedAt, NOW + 5)
  assert.equal(second.createdAt, NOW)
})

test('an unchanged transcript comes back untouched — opening a conversation does not reorder it', () => {
  const thread = [user('u1', 'Orders'), bot('a1', 'Here you go')]
  const first = buildRecord('c1', thread, undefined, NOW)!
  assert.equal(buildRecord('c1', thread, first, NOW + DAY), first)
})

test('the list is newest activity first and holds at most 30 conversations', () => {
  let list: HistoryConversation[] = []
  for (let i = 0; i < 35; i += 1) list = upsert(list, record({ id: `c${i}`, updatedAt: NOW - (35 - i) * HOUR }))
  assert.equal(list.length, HISTORY_LIMITS.conversations)
  assert.equal(list[0]?.id, 'c34')
  assert.ok(!list.some((conversation) => conversation.id === 'c0'))
  // Updating an existing conversation moves it to the top and never duplicates it.
  list = upsert(list, record({ id: 'c10', updatedAt: NOW }))
  assert.equal(list[0]?.id, 'c10')
  assert.equal(list.filter((conversation) => conversation.id === 'c10').length, 1)
})

test('over budget, the oldest conversations go first and the live one goes last', () => {
  const big = (id: string, at: number) => record({ id, updatedAt: at, messages: [user('u1', 'x'.repeat(3000))] })
  const list = [big('live', NOW - 3 * DAY), big('b', NOW - 4 * DAY), big('c', NOW - 5 * DAY)].sort((a, b) => b.updatedAt - a.updatedAt)
  const fitted = fitToBudget(list, 7000, 'live')
  assert.deepEqual(fitted.map((conversation) => conversation.id), ['live', 'b'])
  assert.deepEqual(fitToBudget(list, 4000, 'live').map((conversation) => conversation.id), ['live'])
})

test('a live conversation too big on its own is trimmed from the front, then dropped if it still cannot fit', () => {
  const messages = Array.from({ length: 10 }, (_, i) => user(`u${i}`, `${i}`.repeat(2000)))
  const alone = record({ id: 'live', messages })
  const trimmed = fitToBudget([alone], 9000, 'live')
  assert.equal(trimmed.length, 1)
  assert.ok(trimmed[0]!.messages.length < 10)
  assert.equal(trimmed[0]!.messages.at(-1)?.id, 'u9')
  assert.deepEqual(fitToBudget([alone], 100, 'live'), [])
})

test('a stored list is trusted only where it is well-formed', () => {
  assert.deepEqual(parseHistory(null), [])
  assert.deepEqual(parseHistory('not json'), [])
  assert.deepEqual(parseHistory('{"a":1}'), [])
  const good = record({ id: 'good', updatedAt: NOW })
  const older = record({ id: 'older', updatedAt: NOW - DAY })
  const raw = JSON.stringify([
    older,
    { id: 'no-messages', title: 'x', createdAt: 1, updatedAt: 1 },
    { ...good, messages: [{ id: 'm', role: 'system', text: 'x' }] },
    null,
    good,
  ])
  assert.deepEqual(parseHistory(raw).map((conversation) => conversation.id), ['good', 'older'])
})

test('a part that cannot be drawn is dropped, and the words it came with stay', () => {
  const damaged = [
    { type: 'mystery', props: {} }, { type: 'widgetDraftSet', props: {} }, { type: 'widgetDraftSet', props: { drafts: [null] } }, { type: 'intentCards', props: { cards: [null] } },
    { type: 'intentCards', props: { cards: [{ type: 'chart' }] } }, { type: 'catalogDraft', props: {} }, { type: 'catalogGate', props: {} }, null, 'x',
  ]
  const fine = { type: 'intentCards', props: { cards: [], quickReplies: [{ label: 'a', value: 'a' }] } }
  const good = record({ id: 'good', updatedAt: NOW })
  const raw = JSON.stringify([{ ...good, messages: [
    { id: 'u', role: 'user', text: 'Hello' }, { id: 'a', role: 'assistant', text: 'Hi', componentData: [...damaged, fine] }, { id: 'b', role: 'assistant', text: 'There', componentData: damaged }, { id: 'c', role: 'assistant', text: 'You', componentData: 'x' },
  ] }])
  const [{ messages }] = parseHistory(raw) as [HistoryConversation]
  assert.deepEqual(messages.map((m) => [m.text, m.componentData?.length ?? 0]), [['Hello', 0], ['Hi', 1], ['There', 0], ['You', 0]])
})

test('a place card and a list of tours come back as they were said', () => {
  // Cards inside an answer are plain data: ids and words, with nothing to look up again.
  const places = { type: 'place', props: { places: [
    { id: 'analytics/profit', label: 'Profit', trail: 'Analytics › Profit', about: 'From revenue to net income.', locked: false, tour: { id: 'profit', name: 'Profit tour' } },
    { id: 'commerce/b2b/price-lists', label: 'Price Lists', trail: 'Commerce › B2B › Price Lists', about: 'Prices for a group of customers.', locked: true, missing: 'Commerce Cloud' },
  ] } }
  const tours = { type: 'tours', props: { tours: [{ id: 'b2b', name: 'B2B tour', steps: 7, pitch: 'Seven short steps.', locked: false }] } }
  const thread = [
    user('u1', 'Where do I see profit by channel?'),
    bot('a1', 'You’ll find Profit under Analytics.', [{ type: 'intentCards', props: { cards: [places] } } as never]),
    user('u2', 'Show me around'),
    bot('a2', 'Here are four short tours.', [{ type: 'intentCards', props: { cards: [tours] } } as never]),
  ]
  const saved = buildRecord('c1', thread, undefined, NOW)!
  const [restored] = parseHistory(JSON.stringify([saved]))
  assert.ok(restored, 'the conversation is read back')
  const cardsOf = (index: number) => (restored!.messages[index]!.componentData![0]!.props as unknown as { cards: unknown[] }).cards
  assert.deepEqual(cardsOf(1), [places])
  assert.deepEqual(cardsOf(3), [tours])
})

test('an old row missing its counters still loads', () => {
  const { icon: _icon, draftedCount: _d, addedCount: _a, questions: _q, ...bare } = record({ id: 'c1' })
  const [loaded] = parseHistory(JSON.stringify([bare]))
  assert.equal(loaded?.icon, 'sparkles')
  assert.equal(loaded?.questions, 0)
})

test('rows group by the local day of their last activity', () => {
  const list = [
    record({ id: 'today', updatedAt: NOW - HOUR }),
    record({ id: 'yesterday', updatedAt: new Date(2026, 8, 28, 9, 0).getTime() }),
    record({ id: 'week', updatedAt: new Date(2026, 8, 24, 9, 0).getTime() }),
    record({ id: 'older', updatedAt: new Date(2026, 8, 1, 9, 0).getTime() }),
  ]
  const groups = groupConversations(list, new Date(NOW))
  assert.deepEqual(groups.today.map((c) => c.id), ['today'])
  assert.deepEqual(groups.yesterday.map((c) => c.id), ['yesterday'])
  assert.deepEqual(groups.lastWeek.map((c) => c.id), ['week'])
  assert.deepEqual(groups.older.map((c) => c.id), ['older'])
})

test('quick replies bound to a live flow or clarification are not kept; plain prompt chips are', () => {
  const cards = [{ type: 'insight', props: { headline: 'Lapsed Buyer journey', description: 'x' } }]
  const chips = [{ label: 'Open in journey wizard', value: 'Open the journey wizard' }]
  const thread = [
    user('u1', 'win back customers'),
    bot('a1', 'That fits', [{ type: 'intentCards', props: { cards, quickReplies: chips, bound: true } } as never]),
    bot('a2', 'Which goal?', [{ type: 'intentCards', props: { cards: [], quickReplies: chips, bound: true } } as never]),
    // "Try one of these:" points at its chips — they are just prompts to send, and stay.
    bot('a3', 'Try one of these:', [{ type: 'intentCards', props: { cards: [], quickReplies: chips } } as never]),
  ]
  const built = buildRecord('c1', thread, undefined, NOW)!
  const kept = built.messages[1]!.componentData![0]!.props as { cards: unknown[]; quickReplies?: unknown }
  assert.equal(kept.cards.length, 1)
  assert.equal(kept.quickReplies, undefined)
  // A message that was nothing but bound chips keeps its words and loses the empty card list.
  assert.equal(built.messages[2]!.text, 'Which goal?')
  assert.equal(built.messages[2]!.componentData, undefined)
  // Unbound chips survive, so the text that points at them still makes sense.
  assert.deepEqual((built.messages[3]!.componentData![0]!.props as { quickReplies: unknown[] }).quickReplies, chips)
})

test('one huge message cannot crowd out the other conversations', () => {
  const essay = 'x'.repeat(MESSAGE_TEXT_MAX * 20)
  const built = buildRecord('c1', [user('u1', essay), bot('a1', 'ok')], undefined, NOW)!
  assert.ok(built.messages[0]!.text.length <= MESSAGE_TEXT_MAX)
  assert.ok(built.messages[0]!.text.endsWith('…'))
  const others = Array.from({ length: 5 }, (_, i) => record({ id: `other-${i}`, updatedAt: NOW - (i + 1) * HOUR }))
  const fitted = fitToBudget(upsert(others, built), HISTORY_LIMITS.bytes, 'c1')
  assert.equal(fitted.length, 6, 'every conversation still fits')
})

const quota = () => Object.assign(new Error('full'), { name: 'QuotaExceededError' })

test('isQuotaError recognises the full-storage errors of each browser, and nothing else', () => {
  assert.equal(isQuotaError(quota()), true)
  assert.equal(isQuotaError(Object.assign(new Error('x'), { name: 'NS_ERROR_DOM_QUOTA_REACHED' })), true)
  assert.equal(isQuotaError(Object.assign(new Error('x'), { code: 22 })), true)
  assert.equal(isQuotaError(Object.assign(new Error('blocked'), { name: 'SecurityError' })), false)
  assert.equal(isQuotaError(new Error('boom')), false)
  assert.equal(isQuotaError(null), false)
})

test('a full storage drops the oldest conversation and retries — never the live one', () => {
  const list = [record({ id: 'live', updatedAt: NOW }), record({ id: 'b', updatedAt: NOW - HOUR }), record({ id: 'c', updatedAt: NOW - 2 * HOUR })]
  const writes: string[][] = []
  // Storage that only has room for two conversations.
  const storage = {
    setItem(_key: string, value: string) {
      const ids = (JSON.parse(value) as HistoryConversation[]).map((c) => c.id)
      if (ids.length > 2) throw quota()
      writes.push(ids)
    },
  }
  const kept = persistList(storage, list, KEY, 'live')
  assert.deepEqual(kept.map((c) => c.id), ['live', 'b'])
  assert.deepEqual(writes, [['live', 'b']])
})

test('a blocked storage is not a reason to forget anything', () => {
  const list = [record({ id: 'live', updatedAt: NOW }), record({ id: 'b', updatedAt: NOW - HOUR })]
  let attempts = 0
  const blocked = {
    setItem() {
      attempts += 1
      throw Object.assign(new Error('access denied'), { name: 'SecurityError' })
    },
  }
  assert.deepEqual(persistList(blocked, list, KEY, 'live').map((c) => c.id), ['live', 'b'])
  assert.equal(attempts, 1, 'no retry loop')
  // No storage at all (SSR, storage access denied): the list is just budget-fitted in memory.
  assert.deepEqual(persistList(null, list, KEY, 'live').map((c) => c.id), ['live', 'b'])
})

test('persistList writes under the account\'s own key', () => {
  const seen: string[] = []
  persistList({ setItem: (key) => void seen.push(key) }, [record({ id: 'a' })], KEY)
  assert.deepEqual(seen, ['davinci-history-v3:2000290'])
})

test('a storage too full for even the live conversation forgets nothing', () => {
  const list = [record({ id: 'live', updatedAt: NOW }), record({ id: 'b', updatedAt: NOW - HOUR }), record({ id: 'c', updatedAt: NOW - 2 * HOUR })]
  const full = { setItem() { throw quota() } }
  // Nothing could be written, so nothing may be evicted from memory: the next write that does succeed
  // would otherwise erase conversations that were only dropped from an attempt.
  assert.deepEqual(persistList(full, list, KEY, 'live').map((c) => c.id), ['live', 'b', 'c'])
})

// ── Every part of a conversation survives a reload ───────────────────────────

const catalogDraft = (status = 'draft'): NonNullable<ChatMessage['componentData']>[number] => ({
  type: 'catalogDraft',
  props: { draftId: 'd1', mode: 'create', draft: { title: 'Trail Lamp' }, keys: ['title'], target: { name: 'ProductNew', params: {} }, status } as never,
})

test('a conversation with a product draft, a credit gate or a notice is read back after a reload', () => {
  const messages = [
    user('u1', 'Add a product called Trail Lamp'),
    bot('a1', 'Here is a draft', [catalogDraft()]),
    bot('a2', '', [{ type: 'catalogGate', props: { reason: 'no_credits', wallet: { kind: 'none', limit: 0, used: 0, expired: false } } }]),
    bot('a3', '', [{ type: 'catalogNotice', props: { tone: 'error', headline: 'Too slow', description: 'Try again' } }]),
  ]
  const [read] = parseHistory(JSON.stringify([buildRecord('c1', messages, undefined, NOW)]))
  assert.equal(read?.messages.length, 4)
  assert.equal(read.messages[1]!.componentData?.[0]?.type, 'catalogDraft')
})

test('a conversation that is opened again has no draft waiting for a form that is closed', () => {
  const messages = [
    bot('a1', 'Pick a starting point', [{ type: 'intentCards', props: { cards: [], quickReplies: [{ label: 'A', value: 'A' }], layout: 'list' } }]),
    bot('a2', 'Draft', [catalogDraft()]),
    bot('a3', 'Applied', [catalogDraft('applied')]),
    bot('a4', 'Try one of these:', [{ type: 'intentCards', props: { cards: [], quickReplies: [{ label: 'B', value: 'B' }] } }]),
  ]
  settle(messages)
  const props = messages.map((message) => message.componentData![0]!.props as { status?: string; retired?: boolean })
  assert.equal(props[0]!.retired, true)
  assert.equal(props[1]!.status, 'inactive')
  assert.equal(props[2]!.status, 'applied')
  assert.equal(props[3]!.retired, undefined)
})

// ── One list per account ─────────────────────────────────────────────────────

const memoryStorage = (entries: Record<string, string>) => {
  const kept = new Map(Object.entries(entries))
  return { kept, getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value), removeItem: (key: string) => void kept.delete(key) }
}

test('the list all accounts shared goes to the first account that looks for it, once', () => {
  const storage = memoryStorage({
    [SHARED_HISTORY_KEY]: JSON.stringify([record({ id: 'old', updatedAt: NOW - DAY }), record({ id: 'both', updatedAt: NOW - HOUR })]),
    [historyKey('a')]: JSON.stringify([record({ id: 'own', updatedAt: NOW }), record({ id: 'both', title: 'Its own', updatedAt: NOW - HOUR })]),
  })
  adoptShared(storage, 'a')
  assert.deepEqual(parseHistory(storage.getItem(historyKey('a'))).map(({ id, title }) => [id, title]), [['own', 'Show revenue'], ['both', 'Its own'], ['old', 'Show revenue']])
  assert.equal(storage.getItem(SHARED_HISTORY_KEY), null)
  adoptShared(storage, 'b')
  assert.equal(storage.getItem(historyKey('b')), null)
})

test('one conversation open in two tabs keeps what each of them said', () => {
  const say = (id: string, role: 'user' | 'assistant' = 'user'): ChatMessage => ({ id, role, text: id })
  const start = [say('u1'), say('a1', 'assistant')]
  const first = buildRecord('c', start)!
  const other = buildRecord('c', [...start, say('u2'), say('a2', 'assistant')], first)!
  const mine = buildRecord('c', [...start, say('u3'), say('a3', 'assistant')], other)!
  assert.deepEqual(mine.messages.map((m) => m.id), ['u1', 'a1', 'u2', 'a2', 'u3', 'a3'])
  // Recorded again by either tab, nothing moves and nothing doubles.
  assert.equal(buildRecord('c', [...start, say('u3'), say('a3', 'assistant')], mine), mine)
})
