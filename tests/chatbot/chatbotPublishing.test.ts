// A chatbot as the app keeps it: the builder edits a draft, a store's chat uses what was last
// published, and both are still there after a reload.
// The stores import each other with '@/', so the resolve hook is registered first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const window = new EventTarget()
setMaxListeners(0, window)
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, String(value)) },
    removeItem: (key: string) => { memory.delete(key) },
    key: (index: number) => [...memory.keys()][index] ?? null,
    get length() { return memory.size },
    clear: () => memory.clear(),
  },
  window,
})

const { nextTick } = await import('vue')
const { createPinia, setActivePinia } = await import('pinia')
const { useChatbotStore } = await import('@/stores/useChatbot')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { useDemoStores } = await import('@/stores/useDemoStores')

const VH = 'vitaheal-demo'
const NF = 'northfold-demo'
const VH_KEY = 'mp.vitaheal-demo.chatbot.v3'
const settle = async () => { for (let i = 0; i < 5; i++) await nextTick() }

/** The app started in a browser: an empty one, or the one a reload leaves. */
function start(fresh = true) {
  if (fresh) memory.clear()
  setActivePinia(createPinia())
  return useChatbotStore()
}

test('an edit reaches the store only when it is published, and survives a reload as a draft', async () => {
  const cb = start()
  const seeded = cb.getById(101)!.config.welcomeMessage
  cb.draftFor(101)!.config.welcomeMessage = 'New words'
  assert.equal(cb.onStorefront(VH)!.config.welcomeMessage, seeded)
  assert.equal(cb.hasUnpublishedChanges(101), true)
  await settle()

  const after = start(false)
  assert.equal(after.onStorefront(VH)!.config.welcomeMessage, seeded)
  assert.equal(after.draftFor(101)!.config.welcomeMessage, 'New words')
  assert.equal(after.hasUnpublishedChanges(101), true)

  after.publish(101)
  assert.equal(after.onStorefront(VH)!.config.welcomeMessage, 'New words')
  assert.equal(after.hasUnpublishedChanges(101), false)
  after.draftFor(101)!.config.welcomeMessage = 'Another'
  after.discardDraft(101)
  assert.equal(after.draftFor(101)!.config.welcomeMessage, 'New words')
  await settle()
  assert.equal(start(false).onStorefront(VH)!.config.welcomeMessage, 'New words')
})

test('a chatbot saved before drafts were kept: what shoppers saw is what is published', async () => {
  const first = start()
  const config = { ...JSON.parse(JSON.stringify(first.getById(101)!.config)), welcomeMessage: 'Saved before' }
  memory.clear()
  memory.set(VH_KEY, JSON.stringify({ status: 'Inactive', config }))
  const cb = start(false)
  assert.equal(cb.getByChannel(VH)!.config.welcomeMessage, 'Saved before')
  assert.equal(cb.getById(101)!.status, 'Inactive')
  assert.equal(cb.hasUnpublishedChanges(101), false)
  assert.equal(cb.draftFor(101)!.config.welcomeMessage, 'Saved before')
})

test('a new chatbot is switched on by its first publish, not before, and is kept', async () => {
  const cb = start()
  const id = cb.create('New store', 'https://new.example')
  cb.setStatus(id, 'Active')
  assert.equal(cb.getById(id)!.status, 'Inactive', 'it was never published')
  await settle()
  const kept = start(false)
  assert.equal(kept.getById(id)!.unpublished, true)
  kept.publish(id)
  assert.equal(kept.getById(id)!.status, 'Active')
  assert.equal(kept.getById(id)!.unpublished, undefined)
  await settle()
  const again = start(false)
  assert.equal(again.getById(id)!.status, 'Active')
  assert.equal(again.create('Another', ''), id + 1)
})

test('publishing updates the day it was changed, and leaves a disabled chatbot off', () => {
  const cb = start()
  const disabled = cb.chatbots.find((bot) => bot.status === 'Disabled')!
  const before = disabled.lastModified
  cb.publish(disabled.id)
  assert.equal(disabled.status, 'Disabled')
  assert.notEqual(disabled.lastModified, before)
  assert.match(disabled.lastModified, /^[A-Z][a-z]{2} \d{1,2}, \d{4}$/)
})

test('a store has one chatbot: linking another changes nothing until it is published, then takes its place', async () => {
  const cb = start()
  const id = cb.create('Mine', '')
  cb.draftFor(id)!.channelId = VH
  assert.equal(cb.replacedOn(id, VH)?.id, 101)
  assert.equal(cb.onStorefront(VH)?.id, 101)
  cb.publish(id)
  assert.equal(cb.onStorefront(VH)?.id, id)
  assert.equal(cb.getById(101)!.channelId, null)
  cb.recordConversation({ id: 'live-1', chatbotId: id, channelId: VH, visitor: 'Priya', startedAt: new Date().toISOString(), topic: 'x', resolved: true, messages: [] })
  assert.equal(cb.conversationCount(id), 1)
  await settle()

  const after = start(false)
  assert.equal(after.onStorefront(VH)?.id, id)
  assert.equal(after.getById(101)!.channelId, null)
  assert.deepEqual(after.conversationsFor(id).map((chat) => chat.id), ['live-1'])
  assert.equal(after.chatbots.filter((bot) => bot.channelId === VH).length, 1)

  // Restoring the store puts its own chatbot back on it.
  assert.equal(useDemoStores().restore(VH), true)
  assert.equal(after.onStorefront(VH)?.id, 101)
  assert.equal(after.getById(id)!.channelId, null)
  await settle()
  assert.equal(start(false).onStorefront(VH)?.id, 101)
})

test('a store keeps its chats when its own chatbot moves to another store', async () => {
  const cb = start()
  cb.recordConversation({ id: 'live-1', chatbotId: 101, channelId: VH, visitor: 'Priya', startedAt: new Date().toISOString(), topic: 'x', resolved: true, messages: [] })
  cb.draftFor(101)!.channelId = NF
  cb.publish(101)
  await settle()
  const after = start(false)
  assert.equal(after.onStorefront(NF)?.id, 101)
  assert.equal(after.onStorefront(VH), undefined)
  assert.ok(after.conversationsFor(101).some((chat) => chat.id === 'live-1'))
})

test('a chatbot restored from the archive does not take a store that has another by now', () => {
  const cb = start()
  cb.archive(101)
  const id = cb.create('Mine', '', VH)
  cb.restore(101)
  assert.equal(cb.getByChannel(VH)?.id, id)
  assert.equal(cb.getById(101)!.channelId, null)
})

test('a chatbot made in one account is not in another', async () => {
  const cb = start()
  const accounts = useAccountsStore()
  const id = cb.create('Mine', '')
  await settle()
  accounts.activeId = '2000291'
  await settle()
  assert.equal(cb.getById(id), undefined)
  accounts.activeId = '2000290'
  await settle()
  assert.equal(cb.getById(id)?.store, 'Mine')
})

test('a kept value that is not a chatbot is left out', () => {
  start()
  memory.set('mp.chatbots.v1:2000290', JSON.stringify([null, { id: 40 }, 'x']))
  assert.equal(start(false).chatbots.some((bot) => bot.id === 40), false)
  memory.set('mp.chatbots.v1:2000290', '{')
  assert.ok(start(false).chatbots.length > 10)
})

test('the page counts the chatbots there are', () => {
  const cb = start()
  const { used, limit } = cb.usage
  assert.equal(used, cb.chatbots.filter((bot) => bot.status !== 'Archived').length)
  cb.create('Mine', '')
  assert.deepEqual(cb.usage, { used: used + 1, limit })
})
