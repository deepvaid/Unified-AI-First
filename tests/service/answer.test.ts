// What Da Vinci says of a ticket and writes to a customer: nothing that is not certain for that order.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { greetedAs, isAnswered, orderStands, replyFor, topicOf, type OrderKnown } from '../../src/service/answer.ts'

type Said = { role: 'customer' | 'agent' | 'bot' | 'note'; body: string; at?: number }
const ticket = (...said: Array<Said | string>) => ({
  subject: 'Hello', customer: 'Rohan Bhatia',
  thread: said.map((entry, i) => {
    const { role, body, at = i } = typeof entry === 'string' ? { role: 'customer' as const, body: entry } : entry
    return { id: i + 1, author: role === 'customer' ? 'Rohan Bhatia' : 'Chris Parker', role, action: 'replied', time: new Date(Date.UTC(2026, 11, 20, at)).toISOString(), body }
  }),
})
const order = (more: Partial<OrderKnown> = {}): OrderKnown => ({ number: '#128785', status: 'Processing', isCharged: true, isByHand: false, isRegister: false, canCancel: true, hasLeft: false, isDelivered: false, isReturning: false, ...more })
const sent = order({ status: 'Completed', canCancel: false, hasLeft: true, parcel: { courier: 'FedEx', tracking: '1Z118' } })

test('what a customer writes about, and what only sounds like it', () => {
  for (const [said, topic] of [
    ['Where is my refund?', 'refund'], ['I want my money back', 'refund'], ['Please cancel my order', 'cancel'], ['need help of cancellation', 'cancel'], ['Need help with order cancellation — I ordered the wrong size.', 'cancel'],
    ['Where is my order?', 'delivery'], ['Where are my orders?', 'delivery'], ['I still have not received my order.', 'delivery'], ['When will it arrive?', 'delivery'], ['Any news on order #128649?', 'delivery'], ['Can you send me the tracking number', 'delivery'],
    ['My order was delivered yesterday, but the helmet is cracked. What now?', 'problem'], ['The jacket arrived with a broken zip. Can you help?', 'problem'], ['My parcel arrived today and one item is missing.', 'problem'], ['it was delivered this morning but you sent the wrong colour', 'problem'],
    ['I’d like to exchange my helmet for a size M.', 'exchange'], ['Can I swap it for the blue one?', 'exchange'], ['How do I return this?', 'return'], ['Looking for a bulk order discount on 200 units.', 'larger order'],
    ['It was delivered, thank you!', 'other'], ['Please cancel my subscription.', 'other'], ['I would like to cancel my monthly subscription.', 'other'], ['Please don’t cancel my order, I still want it!', 'other'], ['Please do not cancel it, the new address is right.', 'other'], ['New mail', 'other'],
  ] as const) assert.equal(topicOf(ticket(said)), topic, said)
})

test('a reply says of an order only what is certain', () => {
  const cancel = 'Please cancel my order', where = 'Where is my order?', refund = 'Where is my refund?'
  for (const [said, known, says, never] of [
    [where, order(), /has not been sent yet/, /on its way/],
    [where, sent, /was sent with FedEx\. The tracking number is 1Z118\./, /on its way/],
    [where, order({ isDelivered: true, hasLeft: true, canCancel: false }), /shows as delivered/, /on its way/],
    [where, order({ isReturning: true, status: 'Completed', canCancel: false }), /have your return request/, /not been sent|tracking/],
    [where, order({ isRegister: true, status: 'Completed', hasLeft: true, canCancel: false, number: 'POS-12030' }), /bought in our shop/, /sent|on its way/],
    [where, order({ status: 'Cancelled', canCancel: false }), /is cancelled, so it won’t be sent/, /tracking/],
    [cancel, order(), /can still be cancelled\. Shall I cancel it/, /sent with/],
    [cancel, sent, /was sent with FedEx.*can’t cancel it any more/, /still be cancelled/],
    [cancel, order({ isReturning: true }), /return request/, /still be cancelled/],
    [cancel, order({ isRegister: true, canCancel: false, number: 'POS-12030' }), /bought in our shop/, /sent|cancelled/],
    [refund, order({ refunded: { amount: '$1,040.00', all: true, on: 'Dec 13' } }), /refunded in full on Dec 13: \$1,040\.00/, /not been refunded/],
    [refund, order({ refunded: { amount: '$12.00', all: false } }), /A part of order #128785 was refunded: \$12\.00/, / on [A-Z]/],
    [refund, order({ refunded: { amount: '$20.00', all: false, on: 'Dec 28' }, isByHand: true }), /checking your refund/, /went back|\$20/],
    [refund, order({ status: 'Cancelled', isCharged: false, canCancel: false }), /is cancelled, and you were not charged/, /not been refunded yet/],
    [refund, order({ isCharged: false }), /no payment for order/, /not been refunded yet/],
    [refund, order(), /has not been refunded yet/, /went back/],
  ] as const) {
    const { text, from } = replyFor(ticket(said), known)
    assert.equal(from, 'order')
    assert.match(text, says, `${said} ${JSON.stringify(known)}`)
    assert.doesNotMatch(text, never, `${said} ${JSON.stringify(known)}`)
  }
  assert.match(replyFor(ticket(cancel), null).text, /Which order is it about\?/)
  assert.match(replyFor(ticket(where), null, { unknown: '#128649' }).text, /can’t find order #128649 under your email address/)
  assert.equal(replyFor(ticket(where), null, { seesOrders: false }).from, 'nothing')
  assert.equal(replyFor(ticket('New mail'), order()).from, 'nothing')
})

test('for the person who answers, an order was sent, and nobody knows where it is now', () => {
  assert.equal(orderStands(sent), 'was sent with FedEx')
  assert.equal(orderStands(order({ isRegister: true, hasLeft: true })), 'was sold in the shop')
  assert.equal(orderStands(order({ status: 'Completed', canCancel: false })), 'is completed')
  assert.equal(orderStands(order({ status: 'Cancelled', isCharged: false })), 'is cancelled, and was not charged')
})

test('after the team has answered, a reply does not start again, and no note is ever in it', () => {
  const note = { role: 'note' as const, body: 'Finance: is this a fraud case?' }
  const answered = ticket('I’d like to exchange my helmet for a size M.', { role: 'agent', body: 'Exchange label sent.' }, note)
  assert.equal(isAnswered(answered), true)
  assert.equal(replyFor(answered, order()).from, 'answered')
  assert.equal(isAnswered(ticket('Hello', { role: 'bot', body: 'Thank you for getting in touch.' })), false, 'the bot’s receipt is no answer')
  assert.equal(isAnswered(ticket('Hello', { role: 'agent', body: 'Hi' }, 'And now?')), false)
  for (const said of [answered, ticket('Where is my refund?', note)]) assert.doesNotMatch(replyFor(said, order()).text, /fraud|Finance/)
})

test('somebody’s own words stand as they were said, and a company is not greeted by its first word', () => {
  assert.equal(replyFor(ticket('Hi'), null, { message: 'we open at 9' }).text, 'Hi Rohan,\n\nWe open at 9.')
  assert.equal(replyFor(ticket('Hi'), null, { message: 'the discount is 5%' }).text, 'Hi Rohan,\n\nThe discount is 5%.')
  assert.equal(replyFor(ticket('Hi'), null, { message: 'Hola Rohan, ¿todo bien?' }).text, 'Hola Rohan, ¿todo bien?')
  for (const [name, hello] of [['Rohan Bhatia', 'Rohan'], ['Dr. Anna Ward', 'Anna'], ['The Bike Shop Ltd', 'there'], ['Fraud Prevention Desk', 'there'], ['mia@example.com', 'there'], ['+1 416 555 0100', 'there'], ['Zoë', 'Zoë'], ['', 'there']] as const) assert.equal(greetedAs(name), hello, name)
})
