import { test } from 'node:test'
import assert from 'node:assert/strict'
import { geminiHistory, makeId, repliesLive, type HistoryMessage } from '../../src/davinci/conversation.ts'

const msg = (id: string, role: 'user' | 'assistant', text: string): HistoryMessage => ({ id, role, text })

test('history leaves out only the turn being answered', () => {
  const thread = [msg('u1', 'user', 'Show revenue'), msg('a1', 'assistant', 'Revenue is up'), msg('u2', 'user', 'And orders?')]
  assert.deepEqual(geminiHistory(thread, 'u2'), [
    { role: 'user', text: 'Show revenue' },
    { role: 'assistant', text: 'Revenue is up' },
  ])
})

test('a queued follow-up keeps the previous answer and never sends its own question twice', () => {
  // u2 was queued behind u1's reply: the transcript reads u1, u2, a1 — the current turn is NOT last.
  const thread = [msg('u1', 'user', 'Show revenue'), msg('u2', 'user', 'And orders?'), msg('a1', 'assistant', 'Revenue is up')]
  const history = geminiHistory(thread, 'u2')
  assert.deepEqual(history.map((turn) => turn.text), ['Show revenue', 'Revenue is up'])
})

test('a pause notice stays in the history', () => {
  // The flow pauses for an off-topic question and posts its notice AFTER the question; the advisor's
  // answer to that question still gets to see the notice. (A later "Ok" would be a queued turn — not history yet.)
  const thread = [msg('u1', 'user', 'How do I pick a segment?'), msg('a0', 'assistant', 'Campaign setup is paused'), msg('u2', 'user', 'Ok')]
  assert.deepEqual(geminiHistory(thread, 'u1'), [{ role: 'assistant', text: 'Campaign setup is paused' }])
})

test('empty messages are dropped and the window is the most recent turns', () => {
  const many = Array.from({ length: 10 }, (_, i) => msg(`m${i}`, i % 2 ? 'assistant' : 'user', `turn ${i}`))
  const history = geminiHistory([...many, msg('blank', 'assistant', '  ')], null, 4)
  assert.deepEqual(history.map((turn) => turn.text), ['turn 6', 'turn 7', 'turn 8', 'turn 9'])
})

test('the advisor is told what only the card says: the words of a text, the figures side by side', () => {
  const card = (props: object) => ({ ...msg('a1', 'assistant', 'Here it is.'), componentData: [{ type: 'intentCards', props: { cards: [{ type: 'job', props }] } }] })
  const told = (props: object) => geminiHistory([card(props)], null)[0]!.text
  assert.equal(told({ title: 'Order #1' }), 'Here it is.')
  assert.equal(told({ button: { act: { kind: 'new-text', input: { message: 'Our Winter Sale is on: {{link}}' } } } }), 'Here it is. (The text on the card: “Our Winter Sale is on: {{link}}”)')
  assert.equal(told({ compare: { rows: [{ label: 'Opened', values: ['45.4%', '91.2%'] }, { label: 'Per email', values: ['$1.30', '$31.95'] }] } }), 'Here it is. (On the card: Opened 45.4% and 91.2%; Per email $1.30 and $31.95.)')
})

test('ids are unique even when created in the same millisecond', () => {
  const ids = new Set(Array.from({ length: 200 }, () => makeId('a')))
  assert.equal(ids.size, 200)
})

test('turns queued AFTER the one being answered are not history yet', () => {
  // u2 and u3 were queued behind u1's reply; a1 landed after both were pushed. Answering u2, the model
  // must see u1 and its answer — not "And tickets?" (u3), which has no answer and comes later.
  const thread = [msg('u1', 'user', 'Show revenue'), msg('u2', 'user', 'And orders?'), msg('u3', 'user', 'And tickets?'), msg('a1', 'assistant', 'Revenue is up')]
  assert.deepEqual(geminiHistory(thread, 'u2').map((turn) => turn.text), ['Show revenue', 'Revenue is up'])
  // Answering the last queued turn keeps everything before it.
  assert.deepEqual(geminiHistory([...thread, msg('a2', 'assistant', 'Orders are flat')], 'u3').map((turn) => turn.text), ['Show revenue', 'And orders?', 'Revenue is up', 'Orders are flat'])
})

test('replies to a question of Da Vinci’s are over once the merchant has said something else', () => {
  const asks = (id: string, props: object) => ({ id, role: 'assistant' as const, text: 'Who should receive it?', componentData: [{ type: 'intentCards', props }] })
  const user = (id: string) => ({ id, role: 'user' as const, text: 'hello', componentData: undefined })
  const bound = asks('a1', { bound: true, cards: [] })
  assert.ok(repliesLive([user('u1'), bound], bound))
  assert.ok(!repliesLive([user('u1'), bound, user('u2')], bound))
  // The answer that lands under the same question does not end it: "Campaign setup is paused" keeps its Continue.
  assert.ok(repliesLive([user('u1'), bound, asks('a2', { cards: [] })], bound))
  const prompts = asks('a3', { cards: [] })
  assert.ok(repliesLive([prompts, user('u2')], prompts))
  const retired = asks('a4', { cards: [], retired: true })
  assert.ok(!repliesLive([retired], retired))
})
