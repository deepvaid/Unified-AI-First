import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emailsAsked, journeyTheme, slotVerdict, type PendingSlot } from '../../src/davinci/pendingSlot.ts'
import { isAffirmation, isDecline, isFlowExit } from '../../src/davinci/phrases.ts'

const engine: PendingSlot = { intent: 'engine', slot: 'type', context: { page: 'Home' } }
const journeyGoal: PendingSlot = { intent: 'journey', slot: 'goal', context: {} }
const segment: PendingSlot = { intent: 'segment', slot: 'condition', context: {} }
const journeyOpen: PendingSlot = { intent: 'journey', slot: 'open', context: { goal: 'lapsed-buyer' } }

const table: Array<[PendingSlot, string, 'answer' | 'decline' | 'unrelated']> = [
  [journeyOpen, 'Open the journey wizard', 'answer'],
  [journeyOpen, 'yes please', 'answer'],
  [journeyOpen, 'yes, open it', 'answer'],
  [journeyOpen, "No, don't open it", 'decline'],
  [journeyOpen, 'nope', 'decline'],
  [journeyOpen, 'Please show revenue', 'unrelated'],
  [journeyOpen, 'sure, but show revenue first', 'unrelated'],
  [journeyOpen, 'Draft a different journey', 'unrelated'],
  [journeyGoal, 'Win back lapsed buyers', 'answer'],
  [journeyGoal, 'Recover abandoned carts', 'answer'],
  [journeyGoal, "How's revenue this week?", 'unrelated'],
  [journeyGoal, 'not now', 'decline'],
  [engine, 'What about Newest Products?', 'answer'],
  [engine, 'Trending Products', 'answer'],
  [engine, 'And for the cart page?', 'answer'],
  [engine, 'Show open rate trend for last 30 days', 'unrelated'],
  [engine, 'Add a line chart of orders', 'unrelated'],
  [engine, "How's revenue this week?", 'unrelated'],
  [engine, 'No thanks', 'decline'],
  // Only a bare engine/page name (or a short "what about…") answers — not another question that contains one.
  [engine, 'Trending', 'answer'],
  [engine, 'newest products for the homepage', 'answer'],
  [engine, 'the cart page', 'answer'],
  [engine, 'best sellers', 'answer'],
  [engine, 'frequently bought together', 'answer'],
  [engine, 'use popular', 'answer'],
  [engine, 'show revenue trend', 'unrelated'],
  [engine, 'latest orders', 'unrelated'],
  [engine, 'show latest orders', 'unrelated'],
  [engine, 'order history', 'unrelated'],
  [engine, 'cart abandonment rate', 'unrelated'],
  [engine, "How's the cart page doing?", 'unrelated'],
  [journeyGoal, 'Nurture new leads', 'answer'],
  [journeyGoal, 'I want to welcome new subscribers', 'answer'],
  [journeyGoal, 'how many carts were abandoned', 'unrelated'],
  [journeyGoal, 'who are my leaders', 'unrelated'],
  // Typed and dictated questions are capitalised and often have no "?".
  [journeyGoal, 'How many carts were abandoned', 'unrelated'],
  [journeyGoal, 'What is my abandoned cart rate', 'unrelated'],
  [journeyGoal, 'Can you recover abandoned carts?', 'answer'],
  // A "what about" wrapper doesn't reopen the door; the label the advisor itself names still answers.
  [engine, 'What about cart abandonment rate?', 'unrelated'],
  [engine, 'And how are sales trending?', 'unrelated'],
  [engine, 'What about open rate trend?', 'unrelated'],
  [engine, 'Frequently Purchased Together', 'answer'],
  [engine, 'Trending now', 'answer'],
  [engine, "Let's go with trending", 'answer'],
  [engine, 'yes trending', 'answer'],
  [engine, 'New Arrivals', 'answer'],
  [engine, 'popular instead', 'answer'],
]
table.push(
  // "Who should be in it?"
  [segment, 'People who bought twice in the last 60 days', 'answer'],
  [segment, 'lapsed customers', 'answer'],
  [segment, 'Create a segment of repeat buyers', 'answer'],
  [segment, 'never mind', 'decline'],
  [segment, 'customers in Texas', 'answer'],
  [segment, 'Run a campaign to VIP customers', 'unrelated'],
  [segment, 'How many customers ordered this week?', 'unrelated'],
  [segment, 'Show me orders by channel', 'unrelated'],
)

for (const [slot, text, expected] of table) {
  test(`${slot.intent}/${slot.slot}: "${text}" → ${expected}`, () => {
    assert.equal(slotVerdict(slot, text), expected)
  })
}

test('isFlowExit only fires when the whole message is an exit', () => {
  for (const yes of ['never mind', 'Never mind.', 'No thanks, cancel it', 'no', 'Cancel.', 'forget it', 'not now']) {
    assert.equal(isFlowExit(yes), true, yes)
  }
  for (const no of ['No, I want to promote a sale', 'Stop the campaign from sending', 'Promote an offer', 'Cancel the order for VIP customers']) {
    assert.equal(isFlowExit(no), false, no)
  }
})

test('isDecline / isAffirmation edge cases', () => {
  assert.equal(isDecline('No, show me revenue instead'), false)
  assert.equal(isDecline('thanks'), true)
  assert.equal(isAffirmation('thanks'), false)
  assert.equal(isAffirmation('please'), true)
  assert.equal(isAffirmation('Go ahead'), true)
})

test('a journey nothing was made for is named, and its number of emails is read', () => {
  assert.equal(journeyTheme('Create a birthday journey'), 'birthday')
  assert.equal(journeyTheme('Create a journey called "Spring hello"'), null)
  for (const text of ['Create a journey', 'build me a new email journey for my customers', 'Draft a different journey', 'set up an automation']) assert.equal(journeyTheme(text), null, text)
  assert.equal(slotVerdict({ intent: 'journey', slot: 'goal', context: {} }, 'a birthday journey'), 'answer')
  assert.equal(emailsAsked('Create a win-back journey with 3 emails'), 3)
  assert.equal(emailsAsked('a three-email welcome series'), 3)
  assert.equal(emailsAsked('Create an abandoned cart journey'), null)
})
