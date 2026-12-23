// Service as the app keeps it (src/stores/useTickets.ts and useServiceSettings.ts): tickets, views and
// settings per account in this browser, together, so a refresh and a second tab show the same desk;
// sample tickets follow today's date until something is done on them.
// The stores import each other with '@/', so the resolve hook is registered first.
import { beforeEach, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
let full = false
const window = new EventTarget()
setMaxListeners(0, window)
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (full) throw new Error('QuotaExceededError')
      memory.set(key, String(value))
    },
    removeItem: (key: string) => { memory.delete(key) },
  },
  window: Object.assign(window, { localStorage: { getItem: () => null, setItem: () => {} } }),
})

const { createPinia, setActivePinia } = await import('pinia')
const { useTicketsStore } = await import('@/stores/useTickets')
const { useServiceSettingsStore } = await import('@/stores/useServiceSettings')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { matchesFilters } = await import('@/service/ticketFilters')

const KEY = 'mp.service.v1:2000290'
const DRAFTS_KEY = 'mp.service.drafts.v1:2000290'
/** Lets the stores' watchers save to the browser. */
const settle = async () => { for (let i = 0; i < 5; i++) await Promise.resolve() }

/** The app as a tab starts it: its own stores over the same browser storage. */
function openTab() {
  const pinia = createPinia()
  setActivePinia(pinia)
  return { pinia, tickets: useTicketsStore(), settings: useServiceSettingsStore(), accounts: useAccountsStore() }
}
/** The browser tells every other tab that a key changed. */
const tellOtherTabs = (key: string) => window.dispatchEvent(Object.assign(new Event('storage'), { key }))

beforeEach(() => { memory.clear(); full = false; mock.timers.reset() })

const message = { to: 'rohan.bhatia@example.com', body: 'On its way' }

test('nothing is dated in the future, at any hour of the day', () => {
  for (const at of ['2026-12-22T08:15:00Z', '2026-12-22T08:40:00Z', '2026-12-22T09:55:00Z', '2026-12-22T10:10:00Z']) {
    mock.timers.reset()
    mock.timers.enable({ apis: ['Date'], now: Date.parse(at) })
    const dates = openTab().tickets.tickets.flatMap(t => [t.updatedAt, ...t.thread.map(m => m.time), ...t.activities.map(a => a.time)])
    assert.deepEqual(dates.filter(d => Date.parse(d) > Date.parse(at)), [], at)
    assert.ok(dates.some(d => Date.parse(at) - Date.parse(d) < 86_400_000), 'and the newest is from the last day')
  }
})

test('tickets, views and settings are there after a refresh', async () => {
  const tab = openTab()
  await settle()
  assert.equal(memory.size, 0, 'nothing is kept until something changes')
  const id = tab.tickets.createTicket({
    inboxId: 'support', customer: 'Nadia Newcomer', customerEmail: 'nadia@example.com', type: '', channel: 'Email',
    status: 'New', priority: 'Low', assignee: '', tags: ['Fragile'], subject: 'Broken bell', description: 'It does not ring.',
  })
  tab.tickets.trashMany([1515])
  tab.tickets.sendMessage(id, { mode: 'Reply', ...message })
  tab.tickets.saveView('Medium ones', { ...tab.tickets.customViews[0]!.filters, tags: [], priority: ['Medium'] })
  tab.settings.createTag({ name: 'Fragile', color: 'red' })
  tab.settings.updateInbox('support', { slaMinutes: 540 })
  tab.settings.deleteTemplate('tpl-how-to-login')
  await settle()

  const again = openTab()
  assert.equal(again.tickets.find(id)?.subject, 'Broken bell')
  assert.equal(again.tickets.find(id)?.thread.at(-1)?.body, 'On its way')
  assert.equal(again.tickets.find(1515)?.folder, 'trash')
  assert.equal(again.tickets.tickets.length, 17)
  assert.ok(again.tickets.customViews.some(v => v.name === 'Medium ones'))
  assert.ok(again.settings.tagNames.includes('Fragile'))
  assert.equal(again.settings.findInbox('support')?.slaMinutes, 540)
  assert.equal(again.settings.findTemplate('tpl-how-to-login'), undefined)

  // Ids stay one of a kind after a refresh.
  const tag = again.settings.createTag({ name: 'Second', color: 'sky' })
  assert.equal(again.settings.tags.filter(t => t.id === tag).length, 1)
  again.tickets.sendMessage(id, { mode: 'Reply', ...message })
  const ids = again.tickets.find(id)!.thread.map(m => m.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.ok(memory.get(KEY)!.length < 50_000, 'only what changed is kept')
})

test('a sample ticket follows today until something is done on it, and is moved only once', async () => {
  mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-22T12:00:00Z') })
  const tab = openTab()
  const createdOf = (id: number, from = tab) => from.tickets.find(id)!.createdAt
  const before = { read: createdOf(1522), answered: createdOf(1524) }
  tab.tickets.markRead(1522)
  tab.tickets.sendMessage(1524, { mode: 'Reply', ...message })
  await settle()

  mock.timers.setTime(Date.parse('2026-12-25T12:00:00Z'))
  for (const later of [openTab(), openTab()]) {
    assert.equal(later.tickets.find(1522)?.unread, false)
    assert.equal(Date.parse(createdOf(1522, later)) - Date.parse(before.read), 3 * 86_400_000, 'read only: still follows today')
    assert.equal(createdOf(1524, later), before.answered, 'answered: its dates are history now')
    const thread = later.tickets.find(1524)!.thread.map(m => m.time)
    assert.deepEqual([...thread].sort(), thread, 'and in order')
    later.tickets.markRead(1521)
    await settle()
  }
})

test('two open tabs show the same desk', async () => {
  const one = openTab()
  const two = openTab()
  one.tickets.updateTicket(1522, { priority: 'High' })
  await settle()
  tellOtherTabs(KEY)
  assert.equal(two.tickets.find(1522)?.priority, 'High')
  two.settings.createTag({ name: 'From two', color: 'sky' })
  await settle()
  tellOtherTabs(KEY)
  assert.ok(one.settings.tagNames.includes('From two'))
  assert.equal(openTab().tickets.find(1522)?.priority, 'High', 'saving settings left the tickets alone')
})

test('each account has its own desk', async () => {
  const tab = openTab()
  tab.tickets.updateTicket(1522, { priority: 'High' })
  tab.accounts.switchTo('2000291')
  assert.equal(tab.tickets.find(1522)?.priority, 'Low')
  await settle()
  assert.equal(memory.has('mp.service.v1:2000291'), false, 'looking at another account keeps nothing for it')
  tab.accounts.switchTo('2000290')
  assert.equal(tab.tickets.find(1522)?.priority, 'High')
})

test('storage that is full or blocked, or holds something else, leaves a working desk', async () => {
  full = true
  const tab = openTab()
  tab.tickets.updateTicket(1522, { priority: 'High' })
  await settle()
  assert.equal(tab.tickets.find(1522)?.priority, 'High', 'kept for this page')

  full = false
  for (const odd of ['not json', '[]', '7', '{"desk":{"tickets":[{"id":1522}],"views":"x"},"settings":{"inboxes":[],"tags":[{"id":1}]}}']) {
    memory.set(KEY, odd)
    memory.set(DRAFTS_KEY, odd)
    const next = openTab()
    assert.equal(next.tickets.tickets.length, 16, odd)
    assert.equal(next.tickets.find(1522)?.subject, 'Help with cancellation')
    assert.equal(next.tickets.customViews.length, 4)
    assert.equal(next.settings.inboxes.length, 2)
    assert.equal(next.settings.tags.length, 6)
    assert.deepEqual(next.tickets.drafts, {})
  }
})

test('the sample data can be put back', async () => {
  const tab = openTab()
  tab.tickets.trashMany([1515])
  tab.settings.deleteTag('tag-vip')
  await settle()
  tab.settings.restoreSampleData()
  await settle()
  assert.equal(tab.tickets.find(1515)?.folder, 'inbox')
  assert.ok(tab.settings.tagNames.includes('VIP'))
  assert.equal(memory.size, 0)
})

test('a renamed agent is the same person everywhere', () => {
  const { tickets, settings } = openTab()
  tickets.sendMessage(1522, { mode: 'Note', to: '', body: 'Mine' })
  tickets.saveView('Mine', { ...tickets.customViews[0]!.filters, tags: [], agent: 'Deepak Vaidya' })
  settings.updateAgent('agent-deepak', { name: 'Dee Vaidya' })
  assert.equal(settings.currentAgent.name, 'Dee Vaidya')
  assert.equal(tickets.find(1511)?.assignee, 'Dee Vaidya')
  assert.equal(tickets.find(1522)?.thread.at(-1)?.author, 'Dee Vaidya', 'their own note stays theirs to edit')
  assert.equal(tickets.customViews.at(-1)?.filters.agent, 'Dee Vaidya')
  tickets.sendMessage(1522, { mode: 'Reply', ...message })
  assert.equal(tickets.find(1522)?.thread.at(-1)?.author, 'Dee Vaidya')
  tickets.updateTicket(1522, { priority: 'High' })
  assert.equal(tickets.find(1522)?.activities.at(-1)?.actor, 'Dee Vaidya')
})

test('deleting a tag, type or inbox never leaves a view that shows more than it did', () => {
  const { tickets, settings } = openTab()
  tickets.saveView('Money', { ...tickets.customViews[0]!.filters, tags: ['Refund', 'VIP'] })
  const shown = (name: string) => {
    const view = tickets.customViews.find(v => v.name === name)
    return view ? tickets.visibleTickets.filter(t => (view.inboxId === 'all' || t.inboxId === view.inboxId) && matchesFilters(t, view.filters)).map(t => t.id) : null
  }
  assert.deepEqual(shown('High Value Orders'), [1519])
  assert.deepEqual(shown('From the webstore'), [1516])
  settings.deleteTag('tag-vip')
  assert.equal(shown('High Value Orders'), null, 'it only looked for that tag')
  assert.deepEqual(shown('Money'), [1523, 1517], 'a view with another tag keeps that one')
  settings.deleteType('type-payment')
  assert.equal(shown('Payment Escalations'), null)
  settings.deleteInbox('orders', 'support')
  assert.equal(shown('From the webstore'), null)
  assert.equal(tickets.find(1516)?.inboxId, 'support')
})

test('an agent and a type can be taken off a ticket, and the ticket says so', () => {
  const { tickets } = openTab()
  tickets.updateTicket(1523, { assignee: '' })
  tickets.updateTicket(1523, { type: '' })
  const ticket = tickets.find(1523)!
  assert.deepEqual([ticket.assignee, ticket.type], ['', ''])
  assert.deepEqual(ticket.activities.slice(-2).map(a => a.text), ['Unassigned from Chris Parker', 'Type Payment removed'])
})

test('a reply keeps who was copied and what was attached', () => {
  const { tickets } = openTab()
  tickets.sendMessage(1522, { mode: 'Reply', ...message, cc: 'boss@example.com', attachments: ['label.pdf'] })
  const sent = tickets.find(1522)!.thread.at(-1)!
  assert.deepEqual([sent.cc, sent.bcc, sent.attachments], ['boss@example.com', undefined, ['label.pdf']])
  tickets.sendMessage(1522, { mode: 'Note', to: 'x@example.com', cc: 'boss@example.com', body: 'Private' })
  const note = tickets.find(1522)!.thread.at(-1)!
  assert.deepEqual([note.to, note.cc], [undefined, undefined], 'a note goes to nobody')
})

test('a draft is there after a refresh, and gone once sent', async () => {
  const tab = openTab()
  tab.tickets.drafts[1522] = { mode: 'Reply', from: 'support@maropost.com', to: 'rohan.bhatia@example.com', cc: '', bcc: '', body: 'Half written\n\nBye', attachments: [], signature: '\n\nBye' }
  tab.tickets.drafts[1521] = { mode: 'Reply', from: 'support@maropost.com', to: 'rohan.bhatia@example.com', cc: '', bcc: '', body: '\n\nBye', attachments: [], signature: '\n\nBye' }
  await settle()
  const again = openTab()
  assert.deepEqual(Object.keys(again.tickets.drafts), ['1522'], 'an empty reply box is not a draft')
  assert.equal(again.tickets.drafts[1522]?.body, 'Half written\n\nBye')
  delete again.tickets.drafts[1522]
  await settle()
  assert.deepEqual(openTab().tickets.drafts, {})
})

test('a ticket made by hand in a round-robin inbox gets the next agent, a manual inbox none', () => {
  const { tickets, settings } = openTab()
  const payload = {
    inboxId: 'support', customer: 'Nadia Newcomer', customerEmail: 'nadia@example.com', type: '', channel: '' as const,
    status: 'New' as const, priority: 'Low' as const, assignee: '', tags: [], subject: 'Help', description: 'Please',
  }
  const given = [1, 2, 3, 4, 5].map(() => tickets.find(tickets.createTicket(payload))!.assignee)
  assert.deepEqual([...new Set(given)].sort(), [...settings.agentNames].sort(), 'everyone has a turn')
  assert.equal(given[4], given[0])
  assert.equal(tickets.tickets[0]!.activities.at(-1)?.text, `Assigned to ${given[4]} by round robin`)
  assert.equal(tickets.tickets[0]!.thread[0]?.to, 'support@maropost.com')

  assert.equal(tickets.find(tickets.createTicket({ ...payload, assignee: 'Priya Shah' }))?.assignee, 'Priya Shah')
  const manual = tickets.find(tickets.createTicket({ ...payload, inboxId: 'orders' }))!
  assert.deepEqual([manual.assignee, manual.activities.length, manual.thread[0]?.to], ['', 1, 'orders@maropost.com'])
})

test('no reply template brings a sign-off of its own: the inbox adds one', () => {
  const { settings } = openTab()
  for (const { name, body } of settings.replyTemplates.filter(t => t.kind === 'reply')) assert.doesNotMatch(body, /regards/i, name)
})
