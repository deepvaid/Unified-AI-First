// What a short message means to the card above it (src/davinci/jobs/card.ts), and what is left of a card later.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { saidToCard, settleJob, type JobCardProps } from '../../src/davinci/jobs/card.ts'

const parcel = { carrier: 'UPS', service: 'Standard', trackingNumber: '1Z001' }
const waiting = (): JobCardProps => ({ title: 'x', state: 'open', button: { label: 'Mark 2 as shipped', does: 'confirm', act: { kind: 'ship-orders', orders: [{ orderId: 1, number: '#1', parcel }, { orderId: 2, number: '#2', parcel }] } } })
const done = (): JobCardProps => ({ ...waiting(), state: 'done', undo: { kind: 'ship-orders', day: '2026-12-24', orders: [{ orderId: 1, number: '#1' }] } })

test('"yes" asks for the press, "cancel that" drops the card, and neither is about the order', () => {
  for (const text of ['yes', 'Yes please', 'confirm', 'ok, do it', 'go ahead', 'press the button', 'that’s right', 'Mark 2 as shipped', 'mark them as shipped', 'mark it as shipped', 'ship them']) assert.equal(saidToCard(text, waiting()), 'press', text)
  for (const text of ['no', 'cancel', 'cancel that', 'No, cancel that.', 'never mind', 'forget it', 'don’t do it', 'not now']) assert.equal(saidToCard(text, waiting()), 'drop', text)
  for (const text of ['cancel the order', 'cancel order 128873', 'mark them as shipped with DHL', 'mark all of them but 128873 as shipped', 'mark the first one as shipped', 'mark an order as shipped', 'how’s revenue this week?', 'no, refund it', 'yes, and what about order 128870?']) assert.equal(saidToCard(text, waiting()), null, text)
})

test('once it is done, "undo that" and "cancel that" are Undo', () => {
  for (const text of ['undo', 'undo that', 'no, undo it', 'cancel that', 'take it back', 'mark them as not shipped']) assert.equal(saidToCard(text, done()), 'undo', text)
  for (const text of ['yes', 'thanks', 'cancel the order', 'refund it']) assert.equal(saidToCard(text, done()), null, text)
  const coupon: JobCardProps = { title: 'x', state: 'open', button: { label: 'Create coupon', does: 'confirm', act: { kind: 'new-coupon', input: {} as never } } }
  assert.equal(saidToCard('create coupon', coupon), 'press')
  assert.equal(saidToCard('mark it as shipped', coupon), null)
  assert.equal(saidToCard('yes', { ...coupon, state: 'closed' }), null)
  assert.equal(saidToCard('yes', { title: 'x', state: 'open', button: { label: 'Open order', does: 'open', act: { kind: 'open-order', orderId: 1 } } } as JobCardProps), null)
})

test('a card opened again cannot be confirmed; orders shipped today can still be taken back today', () => {
  const later = (card: JobCardProps, now: Date) => { settleJob(card, now); return { state: card.state, undo: !!card.undo } }
  assert.deepEqual(later(waiting(), new Date(2026, 11, 24)), { state: 'closed', undo: false })
  assert.deepEqual(later(done(), new Date(2026, 11, 24, 23)), { state: 'done', undo: true })
  assert.deepEqual(later(done(), new Date(2026, 11, 25)), { state: 'done', undo: false })
  assert.deepEqual(later({ ...waiting(), state: 'done', undo: { kind: 'new-coupon', promotionId: 1 } }, new Date(2026, 11, 24)), { state: 'done', undo: false })
})

test('however it is said, and only when it is said of the card', () => {
  for (const text of ['okay', 'go ahead and do it', 'approve', 'let’s do it', 'click it']) assert.equal(saidToCard(text, waiting()), 'press', text)
  for (const text of ['can you cancel that', 'I want to cancel that', 'let’s cancel that', 'cancel that one', 'cancel that for now', 'cancel that thanks', 'cancel the shipping', 'cancel all', 'cancel, wrong order']) assert.equal(saidToCard(text, waiting()), 'drop', text)
  for (const text of ['can you cancel that', 'cancel the shipment', 'undo the shipping']) assert.equal(saidToCard(text, done()), 'undo', text)
  for (const text of ['push the end date to January 31', 'press the button for 128873 only', 'push it out with DHL', 'press release about our new scooter', 'hit me with some ideas', 'cancel my subscription', 'stop the campaign', 'cancel the customer’s order']) assert.equal(saidToCard(text, waiting()), null, text)
})

test('a card is only meant when the thing on it is named', () => {
  const coupon: JobCardProps = { title: 'x', state: 'open', button: { label: 'Create coupon', does: 'confirm', act: { kind: 'new-coupon', input: {} as never } } }
  for (const text of ['cancel the coupon', 'create the coupon']) assert.equal(saidToCard(text, waiting()), null, text)
  assert.equal(saidToCard('cancel the shipment', coupon), null)
  assert.equal(saidToCard('undo the coupon', done()), null)
  assert.equal(saidToCard('cancel the coupon', coupon), 'drop')
})
