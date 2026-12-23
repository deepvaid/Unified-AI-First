import { test } from 'node:test'
import assert from 'node:assert/strict'
import { smsSize, smsText } from '../../src/marketing/smsLength.ts'

test('the count is of what is sent: the store’s name and the opt-out line too', () => {
  const sent = (length: number) => smsSize(smsText('a'.repeat(length)))
  assert.deepEqual(sent(155), { length: 193, parts: 2, capacity: 306, special: false })
  assert.equal(sent(122).parts, 1)
  assert.equal(sent(122).length, 160)
  assert.equal(sent(123).parts, 2)
})

test('the short link takes the place of {{link}}, and is gone when the token is', () => {
  assert.equal(smsText('Sale on {{link}}'), 'Scooter Village: Sale on 0.mpt1.co/x7Fh2 Text STOP to opt-out')
  assert.equal(smsText('Sale on'), 'Scooter Village: Sale on Text STOP to opt-out')
})

test('one emoji leaves room for 70 characters in an SMS, 67 when it is split', () => {
  assert.deepEqual(smsSize('a'.repeat(68) + '🎉'), { length: 70, parts: 1, capacity: 70, special: true })
  assert.deepEqual(smsSize('a'.repeat(69) + '🎉'), { length: 71, parts: 2, capacity: 134, special: true })
})

test('a euro sign or a bracket takes two places', () => {
  assert.equal(smsSize('€[').length, 4)
  assert.equal(smsSize('a'.repeat(159) + '€').parts, 2)
  assert.equal(smsSize('é').special, false)
})
