import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filtersFromQuery, filtersToQuery, listKey } from '../../src/service/listQuery.ts'
import { emptyTicketFilters } from '../../src/service/ticketFilters.ts'

const known = { types: ['Payment', 'Bug'], tags: ['VIP', 'Late, lost'] }
/** What the router hands back: a list of one arrives as plain text. */
const throughAddress = (query: Record<string, string | string[]>) =>
  Object.fromEntries(Object.entries(query).map(([key, value]) => [key, Array.isArray(value) && value.length === 1 ? value[0] : value]))

test('filters come back from the address as they went in, commas and all', () => {
  for (const tags of [['Late, lost'], ['Late, lost', 'VIP'], ['VIP']]) {
    const filters = { ...emptyTicketFilters(), tags, status: ['New' as const, 'On Hold' as const], agent: 'Chris Parker', createdWithin: '7d' as const }
    assert.deepEqual(filtersFromQuery(throughAddress(filtersToQuery(filters)), known), filters)
  }
})

test('links from before still open the same list', () => {
  const filters = filtersFromQuery({ type: 'Payment,Bug', status: 'New,Open', priority: 'Urgent' }, known)
  assert.deepEqual([filters.type, filters.status, filters.priority], [['Payment', 'Bug'], ['New', 'Open'], []])
})

test('two addresses show the same list whatever ticket is open', () => {
  assert.equal(listKey({ view: 'My Tickets', selected: '1511' }), listKey({ view: 'My Tickets' }))
  assert.equal(listKey({ tags: ['VIP'], q: undefined }), listKey({ tags: 'VIP' }))
  assert.notEqual(listKey({ view: 'My Tickets' }), listKey({}))
})
