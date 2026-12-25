import { test } from 'node:test'
import assert from 'node:assert/strict'
import { audienceMeant, audiencesNamed, briefTurn, type BriefStep, type BriefTurn } from '../../src/davinci/campaignTurn.ts'

const read = (kind: BriefTurn['kind'], steps: BriefStep[], texts: string[]) => {
  for (const step of steps) for (const text of texts) assert.equal(briefTurn(text, step).kind, kind, `${step}: ${text}`)
}
const ALL: BriefStep[] = ['objective', 'audience', 'readiness']

test('a yes to the draft is a yes, and nothing else is', () => {
  read('create', ['readiness'], [
    'yes', 'Yes, create it', 'Continue with a draft', 'create the draft', 'go ahead', 'draft it please', 'Ready', "I'm ready",
    'looks good', 'yes please', 'ok, make the campaign', 'create an editable draft', 'do it', 'continue', 'Can you create it?',
    'yes go ahead', "yes let's do it", 'yes that works', 'sounds great', 'perfect', 'go for it', 'yes, sounds good', 'ok great thanks',
  ])
  for (const text of [
    'No, do not draft it', 'I am not ready yet', 'Create a coupon for the sale', 'Draft a summer sale campaign for Newsletter Subscribers',
    'go to orders', 'Draft a journey for new subscribers', 'Continue with VIPs in Texas only', 'create a segment of repeat buyers',
  ]) assert.notEqual(briefTurn(text, 'readiness').kind, 'create', text)
})

test('a no ends it at any step', () => {
  read('leave', ALL, [
    'no, thanks', 'No thanks', 'never mind', "I don’t want a campaign", 'I changed my mind', 'No, do not draft it', 'I am not ready yet',
    'not yet', 'cancel', "Thanks, that's all", 'Goodbye', "don't create it", 'no, sorry, I changed my mind',
  ])
  for (const text of ['No, I want to promote a sale', 'thanks', 'Stop the campaign from sending twice']) {
    assert.notEqual(briefTurn(text, 'objective').kind, 'leave', text)
  }
})

test('another job or a question is not taken as the goal or the audience', () => {
  read('elsewhere', ALL, [
    'Take me to orders', 'How many orders today?', 'Add a product called Trail Lamp', "How's revenue this week?", 'Build a VIP segment',
    'Create a welcome journey', 'Create a coupon for the sale', 'Show me a chart of tickets', 'refund order 1042', 'Open the audit log',
    'delete the last segment', 'give me a tour', "What's my best product?", 'orders waiting to be shipped',
  ])
})

test('another campaign is a new brief, "the campaign" is this one', () => {
  read('new-campaign', ALL, [
    'Draft a summer sale campaign for Newsletter Subscribers', 'Run a Black Friday campaign', 'I want another campaign for lapsed buyers', 'Create a new campaign',
  ])
  assert.equal(briefTurn('send it to newsletter subscribers instead', 'readiness').kind, 'answer')
})

test('goals in the merchant’s own words are goals', () => {
  read('answer', ['objective'], [
    'Promote an offer', 'Announce something', 'Reconnect with customers', 'Share a newsletter', 'Announce our new store in Austin', 'win back lapsed customers',
    'Increase sales', 'to get more orders', '20% off orders over $50', 'make people aware of our new store', 'Clear out the winter stock', 'tell customers about our spring event',
    'our 10th birthday', 'to say thank you',
    'Free shipping on orders over $50', 'More repeat orders', 'Generate leads', 'Find new customers', 'Build loyalty', 'Move old stock', 'Update customers about our new hours',
    'Open our new store', 'Write to customers about our new hours', 'Say sorry for the late orders', 'Promote our summer sale 2026',
  ])
  read('answer', ['audience'], ['customers with recent orders'])
})

test('changing the goal or the audience is read as that', () => {
  assert.deepEqual(briefTurn('Change the goal to announce our new store in Austin', 'readiness'), { kind: 'change-goal', goal: 'announce our new store in Austin' })
  assert.deepEqual(briefTurn('actually a different goal', 'audience'), { kind: 'change-goal', goal: null })
  assert.deepEqual(briefTurn('Change brief', 'readiness'), { kind: 'change-goal', goal: null })
  assert.equal(briefTurn('change the audience to High Value Customers', 'readiness').kind, 'change-audience')
  read('recheck', ['readiness'], ["I'm done", "I'm finished", 'all done', 'done', "I'm back", 'recheck', 'check again', "ok, it's done", 'I have finished setting it up'])
  read('skip', ALL, ['Skip for now', 'skip', 'skip this'])
})

test('an audience is found by its whole name, whatever its place in the list', () => {
  const all = [
    { name: 'Master Subscriber List', count: 45250 }, { name: 'Newsletter Subscribers', count: 18432 }, { name: 'VIP Customer Circle', count: 312 },
    { name: 'High-Value Customers', count: 1842 }, { name: 'Repeat Buyers', count: 5621 }, { name: 'Lapsed 90 Days', count: 8520 }, { name: 'Black Friday 2025', count: 28412 },
  ]
  const of = (text: string) => audienceMeant(text, all)?.name ?? null
  assert.equal(of('the Black Friday 2025 list'), 'Black Friday 2025')
  assert.equal(of('Repeat Buyers'), 'Repeat Buyers')
  assert.equal(of('high value customers'), 'High-Value Customers')
  assert.equal(of('send it to newsletter subscribers instead'), 'Newsletter Subscribers')
  assert.equal(of('my VIPs'), 'VIP Customer Circle')
  assert.equal(of('lapsed customers'), 'Lapsed 90 Days')
  assert.equal(of('everyone'), 'Master Subscriber List')
  assert.equal(of('all my subscribers'), 'Master Subscriber List')
  for (const text of ['everyone except VIPs', 'not the VIPs', "don't send it to VIPs", 'Create a fall sale campaign', 'Draft a Halloween campaign', 'a small thank you', 'actually a different goal', 'Reconnect with customers', 'all about helmets']) {
    assert.equal(of(text), null, text)
  }
  assert.deepEqual(audiencesNamed('to Repeat Buyers and Newsletter Subscribers', all).map((a) => a.name).sort(), ['Newsletter Subscribers', 'Repeat Buyers'])
})

test('"send it now" is not an audience, and "send it to my VIPs" is', () => {
  read('send', ALL, ['Send it now', 'send it', 'Schedule it for Friday', 'please send the campaign tomorrow', 'Can you send it now?', 'launch it'])
  for (const text of ['send it to my VIPs', 'send it to newsletter subscribers instead']) assert.equal(briefTurn(text, 'audience').kind, 'answer', text)
})
