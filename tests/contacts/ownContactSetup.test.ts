// Lists, tags, fields, tables, queries and segments of an account someone signed up for: its own, counted from its own contacts.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)
register('../support/bareRouter.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() { return memory.size },
  clear: () => memory.clear(),
}
Object.assign(globalThis, { localStorage, sessionStorage: localStorage, window: Object.assign(new EventTarget(), { localStorage, sessionStorage: localStorage }) })

const { createApp, nextTick } = await import('vue')
const { createPinia } = await import('pinia')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { useCdpEntitiesStore } = await import('@/stores/useCdpEntities')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useContactsStore } = await import('@/stores/useContacts')
const { usePlgStore } = await import('@/stores/usePlg')
const { blankCriterion } = await import('@/segments/model')
const { seedSegments } = await import('@/segments/seeds')
const { segmentsStorageKey } = await import('@/segments/storage')

const DEMO = '2000290'
/** The app as a page load leaves it: what the browser kept is still there. */
const load = () => { createApp({}).use(createPinia()); return { accounts: useAccountsStore(), contacts: useContactsStore(), cdp: useCdpEntitiesStore() } }
const signUp = (companyName: string) => usePlgStore().createTrialAccount({ firstName: '', lastName: '', email: 'sam@example.com', companyName, ownerName: null })
const rows = ({ contacts, cdp }: ReturnType<typeof load>) => JSON.stringify([cdp.lists, cdp.tags, cdp.fields, cdp.defaultFields, cdp.tables, cdp.queries, cdp.secureLists, cdp.relationalTargets, contacts.segments, contacts.lists])
const listNamed = (name: string) => ({
  name, type: 'Normal' as const, addToManageSubscription: false, brand: '', displayName: '', description: '', postUrl: '',
  fromName: '', fromEmail: '', replyTo: '', language: 'English', address: '1 Main Street', carts: [],
})
const rule = (patch: object) => ({ includeAllActive: false, rules: [{ connector: 'AND' as const, criteria: [{ ...blankCriterion(), ...patch }] }] })
const segment = (name: string, patch: object) => ({ name, description: '', count: 0, type: 'Next Gen', status: 'Active', matchLogic: 'all' as const, nextGen: rule(patch) })
const counts = (list: { name: string; count: number }[]) => Object.fromEntries(list.map(({ name, count }) => [name, count]))

test('a new account has no lists, tags, fields, tables, queries or segments, and the demo company keeps its own', async () => {
  memory.clear()
  const app = load()
  app.accounts.switchTo(DEMO)
  const before = rows(app)
  assert.equal(app.contacts.segments.length, seedSegments().length)

  app.accounts.switchTo(signUp('Birch Supply'))
  const { cdp, contacts } = app
  for (const list of [cdp.lists, cdp.tags, cdp.fields, cdp.tables, cdp.queries, cdp.secureLists, cdp.relationalTargets, contacts.segments, contacts.lists]) assert.deepEqual(list, [])
  assert.deepEqual(cdp.defaultFields.map(({ name }) => name), ['First Name', 'Last Name'])
  assert.deepEqual([cdp.brands, cdp.newCarts()], [['Birch Supply'], []])

  cdp.addList(listNamed('Regulars'))
  cdp.updateDefaultField('First Name', 'Friend')
  cdp.addTable({ name: 'orders_2026', columns: [cdp.newColumn()] })
  assert.deepEqual(cdp.relationalTargets, ['orders_2026'])
  const query = cdp.addQuery({ name: 'load', targets: ['orders_2026'], updateType: 'Append', query: 'select 1' })
  cdp.executeQuery(query.id)
  assert.equal(cdp.queries[0]!.records, 0)
  await nextTick()

  app.accounts.switchTo(DEMO)
  assert.equal(rows(app), before)
})

test('lists, tags and segments count the account’s contacts, and are there after a reload', async () => {
  memory.clear()
  let { accounts, contacts, cdp } = load()
  const birch = signUp('Birch Supply')
  accounts.switchTo(birch)
  const regulars = cdp.addList(listNamed('Regulars'))
  contacts.addContact({ email: 'ann@oak.example', firstName: 'Ann', listId: regulars.id, tags: ['Trade'] })
  contacts.addContact({ email: 'bo@gmail.com', firstName: 'Bo' })
  contacts.addSegment(segment('On the list', { category: 'Membership', field: 'Lists', listName: 'Regulars' }))
  contacts.addSegment(segment('Gmail', { field: 'domain name', operator: 'Equals', value: 'gmail.com' }))
  contacts.addSegment(segment('Buyers', { category: 'Purchase Activity', field: 'Placed Orders' }))
  contacts.addSegment({ name: 'Drawer', description: '', count: 0, type: 'Dynamic', status: 'Active', matchLogic: 'all', rules: [{ id: 1, matchAll: true, criteria: [{ id: 2, category: 'Contact Information', field: 'First Name', operator: 'is equal', value: 'ann' }] }] })
  await nextTick()
  const check = () => {
    assert.deepEqual(counts(cdp.lists), { Regulars: 1 })
    assert.deepEqual(counts(cdp.tags), { Trade: 1 })
    assert.deepEqual(contacts.lists.map(({ name, subscribers }) => [name, subscribers]), [['Regulars', 1]])
    assert.deepEqual(counts(contacts.segments), { 'On the list': 1, 'Gmail': 1, 'Buyers': 0, 'Drawer': 1 })
  }
  check()

  ;({ accounts, contacts, cdp } = load())
  accounts.switchTo(birch)
  await nextTick()
  check()

  // The first sale: its buyer is in the segment at once.
  const commerce = useCommerceStore()
  commerce.orders.unshift({ ...commerce.orders[0]!, id: 990001, accountId: birch, channelId: undefined, date: '2026-12-01', total: '40.00', customer: { ...commerce.orders[0]!.customer, email: 'bo@gmail.com' } })
  assert.equal(counts(contacts.segments).Buyers, 1)

  // The contacts follow a tag's new name and a delete; a new list does not get the last one's contacts.
  cdp.updateTag(cdp.tags[0]!.id, 'Wholesale')
  await nextTick()
  assert.deepEqual(counts(cdp.tags), { Wholesale: 1 })
  cdp.deleteTag(cdp.tags[0]!.id)
  await nextTick()
  assert.deepEqual(cdp.tags, [])
  cdp.deleteList(regulars.id)
  assert.equal(cdp.addList(listNamed('Newcomers')).id, regulars.id)
  assert.deepEqual(counts(cdp.lists), { Newcomers: 0 })
})

test('a contact’s page has what is on record, not a sample history', () => {
  memory.clear()
  const { accounts, contacts, cdp } = load()
  accounts.switchTo(DEMO)
  const sample = JSON.stringify(contacts.getContactDetail(1))
  accounts.switchTo(signUp('Birch Supply'))
  const list = cdp.addList(listNamed('Regulars'))
  cdp.addField({ name: 'shoe_size', type: 'Integer', defaultValue: '', displayName: 'Shoe size', description: '', addToEditProfile: false })
  const { id } = contacts.addContact({ email: 'ann@oak.example', listId: list.id, customFields: { shoe_size: '42' } })
  const detail = contacts.getContactDetail(id)!
  assert.deepEqual([detail.campaigns, detail.orders, detail.tickets, detail.abandonedCarts, detail.keywords], [[], [], [], [], []])
  assert.deepEqual(detail.customFields, [{ label: 'Shoe size', value: '42' }])
  assert.deepEqual(detail.lists, [{ name: 'Regulars', type: 'email', subscribed: true }])
  assert.deepEqual(detail.timeline.map(({ title }) => title), ['Contact added'])
  accounts.switchTo(DEMO)
  assert.equal(JSON.stringify(contacts.getContactDetail(1)), sample)
})

test('segments kept from before load without the samples that were beside them', () => {
  memory.clear()
  const { accounts, contacts } = load()
  const birch = signUp('Birch Supply')
  memory.set(segmentsStorageKey(birch), JSON.stringify([{ id: 13, ...segment('Mine', { field: 'domain name', operator: 'Equals', value: 'oak.example' }), lastCalc: '2026-12-20' }, ...seedSegments()]))
  accounts.switchTo(birch)
  assert.deepEqual(contacts.segments.map(({ name }) => name), ['Mine'])
})
