// A partner in an account its merchant already has, as the app runs it (useAccountAccess): what the partner sends, the
// merchant finds and answers, and the partner hears of; wrong codes, a suspended partner, and what a reload keeps.
// The stores import each other with '@/', so the resolve hook is registered first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const keep = () => {
  const memory = new Map<string, string>()
  return { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => { memory.set(key, String(value)) }, removeItem: (key: string) => { memory.delete(key) }, clear: () => { memory.clear() } }
}
Object.assign(globalThis, { localStorage: keep(), sessionStorage: keep(), window: new EventTarget() })

const { nextTick } = await import('vue')
const { createPinia, setActivePinia } = await import('pinia')
const { useAccountAccess } = await import('@/stores/useAccountAccess')
const { useNotifications } = await import('@/stores/useNotifications')
const { usePartnerAdmin } = await import('@/stores/usePartnerAdmin')
const { usePartnerPortal } = await import('@/stores/usePartnerPortal')
const { useRbacStore } = await import('@/stores/useRbac')
const { ACCESS_KEY, TRIES_A_DAY, isAccessBook, noRights } = await import('@/partners/access')

function start(keepWhatIsThere = false) {
  if (!keepWhatIsThere) { localStorage.clear(); sessionStorage.clear() }
  setActivePinia(createPinia())
  return { access: useAccountAccess(), portal: usePartnerPortal(), rbac: useRbacStore() }
}
const SHOP = '2000290'
const form = (code: string, more = {}) => ({ accountId: SHOP, code, asked: { ...noRights(), store: 'edit' as const, apps: 'edit' as const }, why: 'We set up our app in your store and test it with you.', people: ['m1'], ...more })

test('a request goes from the partner to the merchant, and the answer comes back', () => {
  const { access, portal, rbac } = start()
  portal.openCompany('dovetide')
  const waiting = access.waitingAt(SHOP)
  assert.deepEqual(access.ask('dovetide', form(access.codeAt(SHOP))), {})
  assert.equal(access.waitingAt(SHOP), waiting + 1)
  const row = access.rowsAt(SHOP)[0]!
  assert.deepEqual([row.partner.name, row.account, row.status], ['Dovetide Apps', 'Scooter Village', 'Request sent'])
  assert.equal(useNotifications().items[0]!.title, 'Dovetide Apps asks to work in Scooter Village')
  assert.equal(access.visit(row.id), false, 'nothing opens before the merchant says yes')

  assert.equal(access.allow(row.id, { ...noRights(), store: 'view' }), true)
  assert.equal(access.rowById(row.id)!.status, 'Active')
  assert.equal(access.visit(row.id), true)
  assert.equal(rbac.events[0]!.action, 'partner.let_in')
  assert.equal(rbac.events[0]!.targetLabel, 'Dovetide Apps')
  assert.match(rbac.events[0]!.summary, /View online store/)
  assert.ok(portal.news.some(({ text, read }) => text === 'Scooter Village let you in' && !read), 'the partner’s bell says so')
  assert.equal(access.allow(row.id, { ...noRights(), store: 'none' }), false)
})

test('a wrong code says the same as an account that is not there, and five of them are enough for a day', () => {
  const { access } = start()
  const good = access.codeAt(SHOP)
  const wrong = good === '111111' ? '222222' : '111111'
  const first = access.ask('dovetide', form(wrong))
  assert.deepEqual(access.ask('dovetide', form(wrong, { accountId: '9999999' })), first)
  assert.equal(access.triesLeft('dovetide'), TRIES_A_DAY - 2)
  assert.deepEqual(Object.keys(access.ask('dovetide', form(good, { why: '' }))), ['why'])
  assert.equal(access.triesLeft('dovetide'), TRIES_A_DAY - 2, 'an unfinished form is no try')
  for (let tries = access.triesLeft('dovetide'); tries > 0; tries--) access.ask('dovetide', form(wrong))
  assert.match(access.ask('dovetide', form(good)).code!, /tomorrow/, 'not even the right one')
  assert.equal(access.rowsOf('dovetide').length, 0)
  assert.equal(access.triesLeft('fennimoor'), TRIES_A_DAY, 'another partner has its own')
})

test('a new code stops the old one, and leaves who is in', () => {
  const { access } = start()
  const old = access.codeAt(SHOP)
  access.newCode(SHOP)
  assert.notEqual(access.codeAt(SHOP), old)
  assert.ok(access.ask('dovetide', form(old)).code)
  assert.deepEqual(access.ask('dovetide', form(access.codeAt(SHOP))), {})
  assert.equal(access.rowById(`quillmark-${SHOP}`)!.status, 'Active')
})

test('a suspended partner opens nothing until it is active again, and the merchant can still end it', () => {
  const { access } = start()
  const admin = usePartnerAdmin()
  const id = admin.askToSuspend('quillmark', { why: 'Two merchants were promised prices we do not have.', fix: 'Take the prices off your website.', stops: false, urgent: false })!
  admin.actAs('odile')
  admin.answer(id, 'Approved')
  const row = `quillmark-${SHOP}`
  assert.equal(access.rowById(row)!.status, 'Paused')
  assert.equal(access.visit(row), false)
  assert.equal(access.end(row), true)
  assert.equal(access.rowById(row)!.status, 'Ended')
})

test('a reload keeps what was answered, and the sample data can be put back', async () => {
  const { access } = start()
  access.refuse(`fennimoor-${SHOP}`, 'Not this year')
  access.newCode(SHOP)
  const code = access.codeAt(SHOP)
  await nextTick()
  assert.equal(isAccessBook(JSON.parse(localStorage.getItem(ACCESS_KEY)!)), true)

  const after = start(true)
  assert.equal(after.access.rowById(`fennimoor-${SHOP}`)!.status, 'Declined')
  assert.equal(after.access.rowById(`fennimoor-${SHOP}`)!.access.events[0]!.note, 'Not this year')
  assert.equal(after.access.codeAt(SHOP), code)
  after.portal.restore()
  assert.equal(after.access.rowById(`fennimoor-${SHOP}`)!.status, 'Request sent')
  assert.notEqual(after.access.codeAt(SHOP), code)
  assert.equal(localStorage.getItem(ACCESS_KEY), null)
})

test('a browser with a broken record starts with the samples', () => {
  localStorage.clear()
  localStorage.setItem(ACCESS_KEY, '{"rows":[{"id":1}]}')
  const { access } = start(true)
  assert.equal(access.waitingAt(SHOP), 1)
})
