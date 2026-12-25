import assert from 'node:assert/strict'
import { test } from 'node:test'
import { catalogLines } from '../../src/davinci/catalogLine.ts'
import type { ChatComponent, ChatMessage } from '../../src/stores/useCopilot.ts'

const message = (...componentData: ChatComponent[]): ChatMessage => ({ id: 'a', role: 'assistant', text: '', componentData })

test('every catalog card has words where the card is not drawn', () => {
  const draft = { draftId: 'd', mode: 'create', draft: { title: 'Trail Lamp' }, keys: ['title'], target: { name: 'ProductNew', params: {} }, status: 'inactive' }
  assert.deepEqual(catalogLines(message({ type: 'catalogDraft', props: draft as never })), ['Product draft “Trail Lamp”. It is no longer open. Ask again for a new one.'])
  assert.deepEqual(catalogLines(message({ type: 'catalogGate', props: { reason: 'no_credits', wallet: {} } as never })), ['Drafting products needs Co-Pilot credits.'])
  assert.deepEqual(catalogLines(message({ type: 'catalogNotice', props: { tone: 'warning', headline: 'Tell me a little more', description: 'Say what the product is.' } })), ['Tell me a little more. Say what the product is.'])
  assert.deepEqual(catalogLines(message({ type: 'intentCards', props: { cards: [] } })), [])
})
