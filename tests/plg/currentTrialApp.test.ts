// An account someone signed up for, in the replica of the current live app: which account the shared
// screens read as the address moves between it and a live account, the way back, and where links lead.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() { return memory.size },
  clear: () => memory.clear(),
}
Object.assign(globalThis, { localStorage, window: Object.assign(new EventTarget(), { localStorage }) })

const { createRenderer, h, nextTick, ref } = await import('vue')
const { createPinia, setActivePinia } = await import('pinia')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { usePlgStore } = await import('@/stores/usePlg')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { useTrialLabStore } = await import('@/stores/useTrialLab')
const { useChatbotLinks } = await import('@/composables/useChatbotLinks')
const { accountOnArrival, provideTrialAccount } = await import('@/current/kit/trialAccount')

const LIVE = '2002172'
const DEMO = '2000290'

/** The replica's layout with an address, without a page: what it provides, read by a child. */
function openReplica(address: string) {
  const accountId = ref(address)
  let trial!: ReturnType<typeof provideTrialAccount>
  let chatbots!: ReturnType<typeof useChatbotLinks>
  const node = () => ({})
  const { createApp } = createRenderer<object, object>({
    createElement: node, createText: node, createComment: node, insert() {}, remove() {}, setText() {}, setElementText() {}, patchProp() {}, parentNode: () => null, nextSibling: () => null,
  })
  const Child = { setup() { chatbots = useChatbotLinks(); return () => null } }
  createApp({ components: { Child }, setup() { trial = provideTrialAccount(accountId); return () => h(Child) } }).mount({})
  return { accountId, trial, chatbots }
}

test('the shared screens read the trial on its own address only, and there is a way back to it', async () => {
  setActivePinia(createPinia())
  const accounts = useAccountsStore()
  const plg = usePlgStore()
  const id = plg.createTrialAccount({ firstName: '', lastName: '', email: 'sam@example.com', companyName: 'Birch Supply', ownerName: null })
  useDemoStores().createTrialStore(id, 'Birch Supply')
  useTrialLabStore().session = { variant: 'f', accountId: id }

  const { accountId, trial, chatbots } = openReplica(id)
  assert.equal(accounts.activeId, id)
  assert.equal(accountOnArrival(), id, 'a page without an account in its address stays on the trial after a refresh')
  assert.equal(trial.stores.value.length, 1)
  assert.equal(chatbots.plans(), `/current/accounts/${id}/plans`)

  accountId.value = LIVE
  assert.equal(accounts.activeId, DEMO, 'a live account never shows what the trial used up')
  assert.equal(accountOnArrival(), LIVE)
  assert.equal(trial.account.value, null)
  assert.equal(trial.running.value?.id, id, 'the switcher still lists the trial')
  assert.equal(trial.exit.value, null)
  assert.equal(chatbots.plans(), `/current/accounts/${LIVE}/settings`)

  accountId.value = id
  assert.equal(accounts.activeId, id)
  trial.exit.value!()
  await nextTick()
  assert.equal(trial.running.value, null)
  assert.notEqual(accounts.activeId, id)
})
