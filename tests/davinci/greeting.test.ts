import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GUEST_GREETING, GUEST_GREETING_CLIP, greetingFor } from '../../src/davinci/greeting.ts'

test('the greeting names the visitor, and a guest is "there"', () => {
  assert.equal(greetingFor('Sarah'), "Hi Sarah — welcome to Maropost. I'm Da Vinci, how can I help you?")
  assert.equal(GUEST_GREETING, "Hi there — welcome to Maropost. I'm Da Vinci, how can I help you?")
})

test('the recorded clip is the guest greeting, served from the davinci folder', () => {
  assert.equal(GUEST_GREETING, greetingFor('there'))
  assert.equal(GUEST_GREETING_CLIP, '/davinci/greeting-guest.wav')
})
