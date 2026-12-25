// What Settings › API keys, HTTP Post URLs and DNS Setup keep, and as the app runs it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
}
Object.assign(globalThis, { localStorage, window: Object.assign(new EventTarget(), { localStorage }) })

const { nextTick } = await import('vue')
const { createPinia, setActivePinia } = await import('pinia')
const { domainProblem, howToCall, isAccountSetupBook, keyText, startingSetup, webhookUrlProblem } = await import('@/settings/accountSetup')
const { useAccountSetupStore } = await import('@/stores/useAccountSetup')
const { roleIn, useAccountsStore } = await import('@/stores/useAccounts')
const { useOnboardingStore } = await import('@/stores/useOnboarding')

const startApp = () => { setActivePinia(createPinia()); return useAccountSetupStore() }

test('a domain is a name with an ending, and added once', () => {
  const there = startingSetup().sending
  assert.equal(domainProblem(' https://Mail.Example.com/ ', there), null)
  assert.match(domainProblem('scootervillage.com', there)!, /already/)
  for (const wrong of ['', 'mail', 'a b.com', '-x.com', 'me@example.com']) assert.match(domainProblem(wrong, there)!, /Enter a domain/, wrong)
})

test('a webhook goes to a secure address', () => {
  assert.equal(webhookUrlProblem('https://api.example.com/hook'), null)
  for (const wrong of ['', 'api.example.com', 'http://api.example.com', 'https://localhost']) assert.ok(webhookUrlProblem(wrong), wrong)
})

test('a key reads as a sample, and its hidden form shows only its end', () => {
  assert.equal(keyText({ environment: 'production', last4: 'k3x9' }), 'sample-live-key-k3x9')
  assert.equal(keyText({ environment: 'test', last4: 'k3x9' }, true), 'sample-test-key-••••k3x9')
})

test('keys, webhooks and domains are kept per account', async () => {
  const store = startApp()
  const accounts = useAccountsStore()
  const first = accounts.activeId
  const key = store.createKey('Warehouse', 'test')
  store.revokeKey('key-1')
  store.saveWebhook({ label: 'Orders', url: 'https://api.example.com/hook', events: ['Order Created'] })
  store.saveWebhook({ label: 'Renamed', url: 'https://api.example.com/hook', events: ['Order Created'] }, 'hook-1')
  store.deleteWebhook('hook-2')
  store.addDomain('sending', 'https://News.Example.com/')
  store.removeDomain('sending', 'mail.scootervillage.io')
  store.verifyDomain('sending', 'news.example.com')
  await nextTick()

  const again = startApp()
  assert.deepEqual(again.setup.apiKeys.map((one) => one.id), ['key-2', key.id])
  assert.deepEqual(again.setup.webhooks.map((one) => one.label), ['Renamed', 'Orders'])
  assert.deepEqual(again.setup.sending, [{ domain: 'scootervillage.com', verified: true, isDefault: true }, { domain: 'news.example.com', verified: true }])
  assert.doesNotMatch(memory.get('mp.account-setup.v1')!, /sample-/, 'the key itself is not kept')

  const other = useAccountsStore().accounts.find((account) => account.id !== first)!
  useAccountsStore().switchTo(other.id)
  assert.deepEqual(again.setup, startingSetup())
})

test('verifying a domain ticks its task in the setup guide', () => {
  const store = startApp()
  store.addDomain('tracking', 'links.example.com')
  store.verifyDomain('tracking', 'links.example.com')
  assert.equal(useOnboardingStore().completed['link-tracking'], true)
})

test('what the browser kept is checked, and a damaged copy starts over', () => {
  assert.equal(isAccountSetupBook({ a: startingSetup() }), true)
  for (const wrong of [null, [], { a: {} }, { a: { ...startingSetup(), apiKeys: [{}] } }, { a: { ...startingSetup(), sending: 'all' } }]) assert.equal(isAccountSetupBook(wrong), false)
  memory.set('mp.account-setup.v1', '{"a":')
  assert.deepEqual(startApp().setup, startingSetup())
})

test('how to call the API names the account and never a key', () => {
  assert.deepEqual(howToCall('2000290').map((fact) => fact.value), ['2000290', 'https://api.maropost.com/accounts/2000290/', 'Authorization: ApiKey <your key>'])
})

test('the owner and an Admin manage an account, a member does not', () => {
  startApp()
  const accounts = useAccountsStore()
  const seen = accounts.accounts.map((account) => {
    accounts.switchTo(account.id)
    return [roleIn(accounts.activeAccount), accounts.canManage]
  })
  for (const [role, manages] of seen) assert.equal(manages, role !== 'Member', String(role))
  assert.deepEqual([...new Set(seen.map(([role]) => role))].sort(), ['Admin', 'Member', 'Owner'])
})
