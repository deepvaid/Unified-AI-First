// The lists of an account someone signed up for: its own, empty at first, and kept.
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
const { usePlgStore } = await import('@/stores/usePlg')
const { useMarketingAssetsStore } = await import('@/stores/useMarketingAssets')

const DEMO = '2000290'
/** The app as a page load leaves it: what the browser kept is still there. */
const load = () => { createApp({}).use(createPinia()); return { accounts: useAccountsStore(), assets: useMarketingAssetsStore() } }
const signUp = (companyName: string) => usePlgStore().createTrialAccount({ firstName: '', lastName: '', email: 'sam@example.com', companyName, ownerName: null })

test('a signed-up account starts empty, keeps what it makes, and leaves the demo company as it was', async () => {
  memory.clear()
  let { accounts, assets } = load()
  accounts.switchTo(DEMO)
  const demoTags = JSON.stringify(assets.tags)
  assert.ok(assets.tags.length > 0)

  const birch = signUp('Birch Supply')
  accounts.switchTo(birch)
  assert.deepEqual([assets.tags.length, assets.footers.length, assets.coupons.length], [0, 0, 0])
  assets.addTag('Spring')
  // Switched at once: the tag is saved for the account it was made in.
  accounts.switchTo(DEMO)
  assert.equal(JSON.stringify(assets.tags), demoTags)

  const oak = signUp('Oak Supply')
  accounts.switchTo(oak)
  assert.equal(assets.tags.length, 0)

  accounts.switchTo(birch)
  assert.deepEqual(assets.tags.map(({ name }) => name), ['Spring'])
  assets.addTag('Summer')
  await nextTick()

  ;({ accounts, assets } = load())
  assert.equal(accounts.accounts.some(({ id }) => id === birch), true)
  accounts.switchTo(birch)
  assert.deepEqual(assets.tags.map(({ name }) => name).sort(), ['Spring', 'Summer'])
  accounts.switchTo(DEMO)
  assert.equal(JSON.stringify(assets.tags), demoTags)
})

test('a store first opened in a signed-up account still has the demo company’s rows for the others', () => {
  memory.clear()
  createApp({}).use(createPinia())
  const id = signUp('Birch Supply')
  useAccountsStore().switchTo(id)
  const assets = useMarketingAssetsStore()
  assert.equal(assets.tags.length, 0)
  useAccountsStore().switchTo(DEMO)
  assert.ok(assets.tags.length > 0)
})

test('what the browser kept is not trusted when it is no list of rows', () => {
  memory.clear()
  createApp({}).use(createPinia())
  const id = signUp('Birch Supply')
  memory.set(`mp.own.marketing-assets.v1:${id}`, JSON.stringify({ tags: 'x', coupons: [3] }))
  useAccountsStore().switchTo(id)
  assert.deepEqual(useMarketingAssetsStore().tags, [])
})
