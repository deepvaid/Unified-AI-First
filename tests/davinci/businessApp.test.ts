// Subscriptions, business accounts, trade invoices and invitations in the real app: what is found, what a press does and
// what Undo puts back.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { as, memory, open as openApp, type App } from './shopApp.ts'

const { default: router } = await import('@/router')
const { useRbacStore } = await import('@/stores/useRbac')
const { useDaVinciIntents } = await import('@/composables/useDaVinciIntents')
const { answerJob, jobAsked, withoutInvented } = await import('../../src/davinci/jobs/ask.ts')

const open = async (more?: Parameters<typeof openApp>[0]) => {
  const app = await openApp(more)
  const held = (name: string) => app.subscriptions.contracts.find(({ customer }) => customer.name === name)!
  return { ...app, held, everything: () => JSON.stringify([app.subscriptions.contracts, app.trade.applications, app.trade.invoices, useRbacStore().users]) }
}
const row = ({ card }: Awaited<ReturnType<App['say']>>, label: string) => card.rows?.find((entry) => entry.label === label)

test('a delivery is skipped on the button, once, and Undo puts the subscription back exactly', async () => {
  const app = await open()
  const before = app.everything()
  const due = app.held('Emma Collins').nextChargeOn!
  const skip = await app.say("Skip Emma's next delivery")
  assert.equal(app.everything(), before, 'nothing changes before the press')
  assert.equal(skip.card.button!.does, 'confirm')
  await app.press(skip)
  await app.press(skip)
  const after = app.held('Emma Collins')
  assert.ok(after.nextChargeOn! > due)
  assert.equal(after.history.length, JSON.parse(before)[0].find((entry: { number: string }) => entry.number === after.number).history.length + 1, 'pressed twice, skipped once')
  assert.match(skip.card.result!, /^Skipped\. The next charge is on /)
  // As after a reload.
  assert.ok([...memory.values()].some((value) => value.includes(after.nextChargeOn!)), 'the browser keeps it')
  await app.press(skip, 'undo')
  assert.equal(app.everything(), before)
})

test('paused, resumed and moved, each to what the card says', async () => {
  const app = await open()
  const pause = await app.say("Pause Olivia Bennett's subscription")
  await app.press(pause)
  assert.equal(app.held('Olivia Bennett').status, 'Paused')
  await app.press(pause, 'undo')
  assert.equal(app.held('Olivia Bennett').status, 'Active')
  await app.press(await app.say("Resume Sophie's subscription"))
  assert.equal(app.held('Sophie Hayes').status, 'Active')
  await app.say("Move Jacob's next delivery")
  const moved = await app.say('in 40 days')
  const act = moved.card.button!.act as { to: string }
  await app.press(moved)
  assert.equal(app.held('Jacob Turner').nextChargeOn, act.to)
})

test('a card is not used once something else has happened to the subscription, and Undo leaves that alone', async () => {
  const app = await open()
  const emma = app.held('Emma Collins')
  const old = await app.say("Skip Emma's next delivery")
  app.subscriptions.setQty(emma.id, 2, 'customer')
  assert.match((await app.press(old))!.title, /has changed since/)
  assert.equal(app.held('Emma Collins').nextChargeOn, emma.nextChargeOn)
  const pause = await app.say("Pause Emma's subscription")
  await app.press(pause)
  app.subscriptions.resume(emma.id, 'customer')
  assert.match((await app.press(pause, 'undo'))!.title, /Something else has happened/)
  assert.equal(app.held('Emma Collins').status, 'Active')
  // Only the newest card of one subscription can be pressed.
  const first = await app.say("Skip Emma's next delivery")
  await app.say('pause it instead')
  assert.equal(first.card.state, 'closed')
})

test('nothing is prepared on a guess', async () => {
  const app = await open()
  const before = app.everything()
  for (const [said, answer] of [
    ["Pause Olivia's subscription until March", /can’t work out “until March”.*not for a time/], ["Skip Emma's next two deliveries", /can’t work out “two”.*one delivery at a time/], ["Skip Emma's subscription this month", /can’t work out “this month”/],
    ["Move Jacob's next delivery to when he is back", /can’t work out “when he is back”.*Which day/], ["Skip Bob's next delivery", /Nobody called Bob/], ['Skip S-9999', /can’t find subscription S-9999/],
    ["Skip Lily's next delivery", /is cancelled, so there is nothing to skip/], ["Skip Sophie's next delivery", /is paused, so no delivery is coming/], ["Skip Noah's next delivery", /did not go through.*declined/],
    ["Resume Emma's subscription", /is running already/], ["Pause Sophie's subscription", /is paused already/], ["Move Jacob's next delivery to 2020-01-01", /is not after today/],
  ] as const) {
    const { text, card } = await app.say(said)
    assert.match(text, answer, said)
    assert.notEqual(card?.button?.does, 'confirm', said)
  }
  assert.equal(app.everything(), before)
})

test('what takes money, ends something, decides or lets somebody in is opened on its page, and not done', async () => {
  const app = await open()
  const before = app.everything()
  for (const [said, page, start] of [
    ["Cancel Emma's subscription", 'SubscriptionDetail', 'cancel'], ["Retry Noah's payment", 'SubscriptionDetail', 'retry'], ["Charge Emma's subscription now", 'SubscriptionDetail', 'charge'], ["Change Emma's plan", 'SubscriptionDetail', 'plan'],
    ['Approve Riverbend Strength', 'WholesaleApplicationDetail', undefined], ['Reject the Harlow Pharmacy application', 'WholesaleApplicationDetail', undefined], ['Mark INV-1002 as paid', 'TradeInvoices', undefined],
  ] as const) {
    const { card } = await app.say(said)
    const { does, act } = card.button!
    assert.equal(does, 'open', said)
    assert.ok(act.kind === 'open-page' && act.routeName === page && act.query?.start === start, `${said}: ${JSON.stringify(act)}`)
  }
  const invite = await app.say('Invite tom@example.com as a stock counter')
  assert.equal(invite.card.button!.act.kind, 'open-invite')
  assert.match(row(invite, 'Allows')!.value, /Counts and adds stock/)
  assert.equal(app.everything(), before)
})

test('an invitation is handed to the Users page, and its address is never in the page’s', async () => {
  const app = await open()
  const { held } = await app.say('Invite tom@example.com as a stock counter') as never as { held: { props: { button: { act: object } } } }
  const to = app.plan && useDaVinciIntentsIn(app).cardDestination(held as never, `job:${JSON.stringify(held.props.button.act)}`)
  assert.ok(to && 'to' in to)
  assert.doesNotMatch(JSON.stringify(to), /example\.com/)
  assert.deepEqual(useRbacStore().inviteDraft, { emails: ['tom@example.com'], roleIds: ['role-mcc-stock-counter'] })
  assert.match((await app.say('Invite tom@maropost.com as a stock counter')).text, /has an invitation already/)
  assert.match((await app.say('Add tom@example.com as an admin')).text, /roles fit “admin”/)
  assert.match((await app.say('Invite tom@example.com as a juggler')).text, /can’t find a role called “juggler”/)
  // A request of its own is no answer to the question before it.
  await app.say('Invite Tom as a stock counter')
  assert.equal((await app.say('tom.b@example.com')).card.title, 'Invite tom.b@example.com')
})
const useDaVinciIntentsIn = (app: unknown) => (app as { intents?: ReturnType<typeof useDaVinciIntents> }).intents ?? useDaVinciIntents()

test('applications and invoices are counted as their pages count them', async () => {
  const app = await open()
  const pending = app.trade.applications.filter(({ status }) => status === 'Pending')
  const list = await app.say('Any applications waiting?')
  assert.match(list.text, new RegExp(`^${pending.length} applications`))
  assert.equal(list.card.items!.length + list.card.more!, pending.length)
  const unpaid = app.trade.invoices.filter(({ receipt, voidedOn }) => !receipt && !voidedOn)
  const owed = await app.say('Who owes us money?')
  const sum = unpaid.reduce((total, { amount }) => total + amount.amount, 0) / 100
  assert.ok(owed.text.includes(sum.toLocaleString('en-US', { style: 'currency', currency: 'USD' })), owed.text)
  assert.match((await app.say('How much does Acme owe us?')).text, /can’t find a company called Acme/)
  assert.equal((await app.say('INV-1001')).card.items!.length, 2, 'two stores have an INV-1001')
})

test('the advisor is told what is owed and what waits, and nothing a role or a plan leaves out', async () => {
  const app = await open()
  const told = () => app.context.contextBlock.value
  assert.match(told(), /Trade invoices that are not paid: 3 \(.*Northside Tire & Brake owes \$731\.10, overdue/)
  assert.match(told(), /Subscriptions: 15 \(8 active, 2 paused/)
  assert.match(told(), /wait for an answer: 10/)
  as(app, 'role-msc-agent')
  assert.doesNotMatch(told(), /Trade invoices|Subscriptions:|business account/)
})

test('who may', async () => {
  const app = await open()
  as(app, 'role-analyst')
  for (const said of ["Skip Emma's next delivery", 'Any applications waiting?', 'Any overdue invoices?', 'Invite tom@example.com as a stock counter', "Show Emma's subscription"]) {
    const { text, card } = await app.say(said)
    assert.match(text, /Your role can’t/, said)
    assert.equal(card, undefined, said)
  }
  const other = await open()
  const card = await other.say("Skip Emma's next delivery")
  as(other, 'role-mcc-stock-counter')
  assert.match((await other.press(card))!.title, /Your role can’t/)
})

test('a new trial has none of them', async () => {
  const app = await open({ trial: true })
  assert.match((await app.say('Which subscriptions are paused?')).text, /no subscriptions in this account yet/)
  assert.match((await app.say('Any applications waiting?')).text, /No application .* is waiting/)
  assert.match((await app.say('Who owes us money?')).text, /no trade invoices/)
})

test('what is said next is about the subscription on the card, or on the page', async () => {
  const app = await open()
  await app.say("Show Emma's subscription")
  assert.match((await app.say('pause it instead')).text, /^Emma Collins’s subscription will be paused/)
  await app.say("Move Jacob's next delivery to January 20")
  assert.match((await app.say('make it January 25')).text, /to 25 Jan/)
  await app.say("Show Emma's subscription")
  assert.match((await app.say('cancel it')).text, /at the cancellation/)
  assert.match((await app.say("Skip Emma's next delivery and pause Olivia's subscription")).text, /^Emma[^]*Next: “Pause Olivia's subscription”/)
  assert.match((await app.say("Skip Emma's next delivery. Pause Olivia's subscription.")).text, /^Emma[^]*Next: “Pause Olivia's subscription”/)
  app.copilot.messages.splice(0)
  await router.push({ name: 'SubscriptionDetail', params: { accountId: '2000290', subscriptionId: app.held('Olivia Bennett').id } })
  assert.match((await app.say('skip the next delivery')).text, /^Olivia Bennett/)
})

test('the advisor puts in nobody and nothing that was not said', () => {
  const now = new Date(2026, 11, 28, 11)
  const checked = (request: string, said: string, talk = said) => withoutInvented(request, { said, talk, facts: '' }, now)
  assert.equal(checked("Skip Emma's next delivery", 'Emma no quiere la próxima entrega'), "Skip Emma's next delivery")
  assert.equal(checked("Skip Emma's next delivery", 'she wants no parcel next time'), 'Skip a delivery')
  assert.equal(checked("Move Jacob's next delivery to January 20", 'jacob is away, send it a bit later'), 'Move the next delivery of Jacob')
  assert.equal(checked("Move Jacob's next delivery to January 20", 'jacob will es am 20. Januar'), "Move Jacob's next delivery to January 20")
  assert.equal(checked('Invite tom@example.com as a stock counter', 'let tom count the stock'), 'Invite a new user as a stock counter')
  assert.equal(checked('Show invoice INV-1002', 'is the northside bill paid'), 'Show unpaid invoices')
  for (const said of ['Skip a delivery', 'Move the next delivery of Jacob', 'Invite a new user as a stock counter', 'Show unpaid invoices', 'Which applications are waiting?']) assert.ok(jobAsked(said, now), said)
  assert.equal(answerJob('Skip a delivery', 'subscription', 'refund order 128874', now), null, 'another job is no answer')
})
