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

test('a demo account shown on a trial has the sample usage; an account of someone’s own starts at nothing', () => {
  memory.clear()
  createApp({}).use(createPinia())
  const plg = usePlgStore()
  const used = () => [plg.usage.chatbots.used, plg.usage.emailSends.used, plg.usage.skus.used, plg.usage.aiTokens.used]
  useAccountsStore().switchTo(DEMO)
  for (const [preset, tokens] of [['trial-d3', 12_400], ['trial-d12', 46_900], ['trial-expired', 12_400]] as const) {
    plg.applyDemoPreset(preset)
    assert.deepEqual(used(), [1, 2_350, 148, tokens], preset)
  }
  useAccountsStore().switchTo(signUp('Birch Supply'))
  assert.deepEqual(used(), [0, 0, 0, 0])
  plg.applyDemoPreset('trial-d3')
  assert.deepEqual(used(), [0, 0, 0, 0])
})

test('a number is given once: not again after a delete, a reload or a look at another account', async () => {
  memory.clear()
  let { accounts, assets } = load()
  accounts.switchTo(DEMO)
  const highest = Math.max(...assets.tags.map(({ id }) => id))
  assert.equal(assets.addTag('Demo').id, highest + 1)
  // The demo company's lists give the next number, as they always did.
  assets.deleteTag(highest + 1)
  assert.equal(assets.addTag('Demo again').id, highest + 1)

  const birch = signUp('Birch Supply')
  accounts.switchTo(birch)
  assert.equal(assets.addTag('Spring').id, 1)
  assets.deleteTag(1)
  assert.equal(assets.addTag('Summer').id, 2)
  await nextTick()
  assets.deleteTag(2)
  accounts.switchTo(DEMO)
  accounts.switchTo(birch)
  assert.deepEqual([assets.tags.length, assets.addTag('Autumn').id], [0, 3])
  await nextTick()
  assets.deleteTag(3)
  await nextTick()

  ;({ accounts, assets } = load())
  accounts.switchTo(birch)
  assert.deepEqual([assets.tags.length, assets.addTag('Winter').id], [0, 4])
  accounts.switchTo(signUp('Oak Supply'))
  assert.equal(assets.addTag('First').id, 1)
})

test('rows kept without their highest number, or with a broken one, go on from the rows', () => {
  for (const last of [undefined, 'x', null, { tags: 'x' }, { tags: 2 }]) {
    memory.clear()
    const { accounts, assets } = load()
    const id = signUp('Birch Supply')
    memory.set(`mp.own.marketing-assets.v1:${id}`, JSON.stringify({ tags: [{ id: 5, name: 'Spring', createdAt: '', updatedAt: '' }], last }))
    accounts.switchTo(id)
    assert.equal(assets.addTag('Summer').id, 6)
  }
})
