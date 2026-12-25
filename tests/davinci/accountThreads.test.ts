// Da Vinci's conversations as the app keeps them: one live conversation and one history per account, an
// answer that lands in the conversation it was asked in, and a campaign brief that ends with its thread.
// The stores import each other with '@/', so the resolve hook is registered first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const window = new EventTarget()
setMaxListeners(0, window)
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() { return memory.size },
  clear: () => memory.clear(),
}
Object.assign(window, { localStorage })
Object.assign(globalThis, { localStorage, window })

const { createPinia, setActivePinia } = await import('pinia')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { useCopilotStore } = await import('@/stores/useCopilot')
const { useDaVinciHistory } = await import('@/composables/useDaVinciHistory')
const { useDaVinciOnboardingStore } = await import('@/stores/useDaVinciOnboarding')

const A = '2000290'
const B = '2000291'
const history = useDaVinciHistory()

function startApp() {
  setActivePinia(createPinia())
  const accounts = useAccountsStore()
  accounts.switchTo(A)
  history.clearAll()
  const copilot = useCopilotStore()
  return { accounts, copilot }
}
const ask = (copilot: ReturnType<typeof useCopilotStore>, text: string) => {
  copilot.messages.push({ id: `u-${text}`, role: 'user', text })
  copilot.chatMode = true
  return copilot.home()
}
const words = (copilot: ReturnType<typeof useCopilotStore>) => copilot.messages.map((message) => message.text)

test('another account starts empty, and the first one still has its conversation', () => {
  const { accounts, copilot } = startApp()
  ask(copilot, 'Revenue of A')
  accounts.switchTo(B)
  assert.deepEqual(words(copilot), [])
  assert.equal(copilot.chatMode, false)
  assert.deepEqual(history.items.value.map((item) => item.title), [])
  ask(copilot, 'Revenue of B')
  accounts.switchTo(A)
  assert.deepEqual(words(copilot), ['Revenue of A'])
  assert.deepEqual(history.items.value.map((item) => item.title), ['Revenue of A'])
  accounts.switchTo(B)
  assert.deepEqual(words(copilot), ['Revenue of B'])
})

test('an answer still being worked out lands in the account it was asked in, and in its history', () => {
  const { accounts, copilot } = startApp()
  const home = ask(copilot, 'Question of A')
  accounts.switchTo(B)
  assert.equal(copilot.isElsewhere(home), true)
  assert.equal(copilot.land(home, { id: 'late', role: 'assistant', text: 'Answer of A' }), true)
  assert.deepEqual(words(copilot), [])
  assert.equal(history.get(home.conversationId, A)?.messages.at(-1)?.text, 'Answer of A')
  accounts.switchTo(A)
  assert.deepEqual(words(copilot), ['Question of A', 'Answer of A'])
})

test('an answer that comes after New chat lands in the conversation it was asked in, and never in the new one', () => {
  const { copilot } = startApp()
  const home = ask(copilot, 'Question')
  copilot.resetConversation()
  assert.ok(copilot.isElsewhere(home))
  assert.equal(copilot.land(home, { id: 'late', role: 'assistant', text: 'Late' }), true)
  assert.deepEqual(words(copilot), [])
  assert.deepEqual(history.get(home.conversationId)!.messages.map((m) => m.text), ['Question', 'Late'])
})

test('an answer whose conversation was deleted is dropped', () => {
  const { copilot } = startApp()
  const home = ask(copilot, 'Question')
  copilot.resetConversation()
  copilot.deleteConversation(home.conversationId)
  assert.equal(copilot.land(home, { id: 'late', role: 'assistant', text: 'Late' }), false)
  assert.equal(history.get(home.conversationId), undefined)
})

test('a conversation deleted in another tab is not recorded again by this one', () => {
  const { copilot } = startApp()
  const { conversationId } = ask(copilot, 'Question')
  copilot.resetConversation()
  copilot.restoreConversation(conversationId)
  window.dispatchEvent(new Event('pagehide')) // recorded
  assert.ok(history.get(conversationId))
  history.remove(conversationId) // the other tab
  window.dispatchEvent(new Event('pagehide'))
  assert.equal(history.get(conversationId), undefined)
  // Said on: it is a conversation again.
  copilot.messages.push({ id: 'u-more', role: 'user', text: 'More' })
  window.dispatchEvent(new Event('pagehide'))
  assert.ok(history.get(conversationId))
})

test('a question of Da Vinci’s is still open when its conversation is opened again', () => {
  const { copilot } = startApp()
  const { conversationId } = ask(copilot, 'Create a segment')
  copilot.pendingSlot = { intent: 'segment', slot: 'condition', context: {} }
  copilot.resetConversation()
  assert.equal(copilot.pendingSlot, null)
  copilot.restoreConversation(conversationId)
  assert.deepEqual(copilot.pendingSlot, { intent: 'segment', slot: 'condition', context: {} })
})

test('a campaign brief begun in passing ends with New chat and when another conversation is opened', () => {
  const { copilot } = startApp()
  const onboarding = useDaVinciOnboardingStore()
  const brief = () => { onboarding.begin(A); onboarding.setStage('objective') }

  const first = ask(copilot, 'First').conversationId
  copilot.resetConversation()
  ask(copilot, 'Run a campaign')
  brief()
  assert.equal(onboarding.isEngagedFor(A), true)
  assert.equal(copilot.restoreConversation(first), true)
  assert.equal(onboarding.isEngagedFor(A), false)

  brief()
  copilot.resetConversation()
  assert.equal(onboarding.isEngagedFor(A), false)

  // The guided first campaign goes on.
  copilot.beginOnboarding(A)
  brief()
  copilot.resetConversation()
  assert.equal(onboarding.isEngagedFor(A), true)
})
