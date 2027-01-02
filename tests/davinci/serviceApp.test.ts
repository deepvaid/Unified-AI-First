// The ticket jobs in the real app: what is found, what a press does and what Undo takes back.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PLACES, beIn } from '../support/places.ts'
import { as, memory, open as openApp, type App } from './shopApp.ts'

const { default: router } = await import('@/router')
const { useTicketsStore } = await import('@/stores/useTickets')
const { useServiceSettingsStore } = await import('@/stores/useServiceSettings')
const { jobAsked } = await import('../../src/davinci/jobs/ask.ts')

const open = async (more?: Parameters<typeof openApp>[0]) => {
  const app = await openApp(more)
  const tickets = useTicketsStore()
  return { ...app, tickets, settings: useServiceSettingsStore(), ticket: (id: number) => tickets.find(id)!, everything: () => JSON.stringify([tickets.tickets, tickets.drafts]) }
}
const row = ({ card }: Awaited<ReturnType<App['say']>>, label: string) => card.rows?.find((entry) => entry.label === label)
const at = (id: number) => router.push({ name: 'TicketDetail', params: { accountId: '2000290', id: String(id) } })

test('a ticket is summed up from what it holds, and a stranger’s words stay on the card', async () => {
  const app = await open()
  const before = app.everything()
  const { text, card, about, chips } = await app.say('Summarize ticket 1523')
  assert.match(text, /^Ticket #1523 from Rohan Bhatia is open and with Chris Parker\. It is about a refund\. Order #\d+ was refunded in full/)
  assert.doesNotMatch(text, /still don’t see the money|Finance confirms/)
  assert.deepEqual(card.bubbles!.map(({ author }) => author), ['Rohan Bhatia', 'Chris Parker'])
  assert.match(row({ card } as never, 'Pinned note')!.value, /Finance confirms/)
  // With its order: "cancel the order" after it means that one.
  assert.equal(about, 'Summarize ticket #1523 · order 127440')
  for (const { value } of chips) assert.ok(jobAsked(value, new Date()), value)
  assert.match((await app.say('Summarize ticket 1599')).text, /can’t find ticket #1599/)
  assert.equal(app.everything(), before)
})

for (const there of PLACES) {
  test(`${there.place}: a refund is told by its own day`, async (t) => {
    beIn(t, there)
    const app = await open()
    const [, number, day] = /Order (#\d+) was refunded in full on [A-Z][a-z]+ (\d+)/.exec((await app.say('Summarize ticket 1523')).text)!
    assert.equal(Number(day), Number(app.commerce.orders.find(({ orderNumber }) => orderNumber === number)!.refunds![0]!.at.slice(8, 10)))
  })
}

test('which one is meant: asked when several fit, and answered by a word, a place or a number', async () => {
  const app = await open()
  for (const [answer, id] of [['the refund one', 1523], ['the second one', 1523], ['1521', 1521], ['the first one', 1524]] as const) {
    assert.match((await app.say('Summarize Rohan’s ticket')).text, /There are 5 tickets from Rohan/)
    assert.match((await app.say(answer)).text, new RegExp(`^Ticket #${id} `), answer)
  }
  assert.match((await app.say('Summarize the latest ticket')).text, /^Ticket #1524 /)
  await at(1514)
  assert.match((await app.say('summarize this')).text, /^Ticket #1514 /)
  // "It" is what we were talking about, and "this ticket" the one on the page.
  await app.say('Summarize ticket 1519')
  assert.match((await app.say('close it')).text, /^Ticket #1519 /)
  await app.say('Summarize ticket 1519')
  assert.match((await app.say('close this ticket')).text, /^Ticket #1514 /)
})

test('a list counts what the page counts, and “them” is what was listed', async () => {
  const app = await open()
  const waiting = app.tickets.visibleTickets.filter(({ status }) => status === 'New' || status === 'Open')
  const list = await app.say('Which tickets are waiting for an answer?')
  // As many as the page and Today count, and how many of them wait.
  assert.match(list.text, new RegExp(`There are ${waiting.length} new or open tickets\\. Your team has answered 1, so ${waiting.length - 1} wait for an answer`))
  assert.ok(!list.card.items!.some(({ title }) => title === 'Where is my refund?'))
  assert.deepEqual((list.card.button!.act as { query: unknown }).query, { status: ['New', 'Open'] })
  const them = await app.say('assign them to Priya')
  assert.match(them.text, new RegExp(`the 4 I listed, and not the other ${waiting.length - 5}`))
  assert.equal((them.card.button!.act as { of: unknown[] }).of.length, 4)
  assert.match((await app.say('How many tickets are open?')).text, /There are 2 open tickets, and 8 new ones/)
  assert.match((await app.say('Show tickets from Nobody')).text, /There are no tickets/)
})

test('assigning: to an agent there is, nothing before the press, and Undo gives each back to whoever had it', async () => {
  const app = await open()
  const before = app.ticket(1523).assignee
  const both = await app.say('Assign tickets 1523 and 1519 to Priya')
  assert.equal(app.ticket(1523).assignee, before)
  await app.press(both)
  assert.deepEqual([app.ticket(1523).assignee, app.ticket(1519).assignee], ['Priya Shah', 'Priya Shah'])
  assert.match(app.ticket(1519).activities[app.ticket(1519).activities.length - 1]!.actor, /^Da Vinci for /)
  // Somebody else took one of them since.
  app.tickets.updateTicket(1519, { assignee: 'Sushant Rana' })
  await app.press(both, 'undo')
  assert.deepEqual([app.ticket(1523).assignee, app.ticket(1519).assignee], [before, 'Sushant Rana'])
  assert.match(both.card.result!, /#1519 was changed since/)

  for (const said of ['Assign ticket 1521', 'Assign ticket 1521 to Tom']) {
    assert.match((await app.say(said)).text, /Who should get it\?/)
    assert.equal(row(await app.say('Priya'), 'With')!.value, 'Priya Shah')
  }
  assert.equal(row(await app.say('no, to Sushant'), 'With')!.value, 'Sushant Rana')
  const late = await app.say('Assign ticket 1521 to Chris')
  app.tickets.updateTicket(1521, { assignee: 'Priya Shah' })
  assert.match((await app.press(late))!.sub!, /changed by somebody since/)
  assert.equal(app.ticket(1521).assignee, 'Priya Shah')
})

test('closing says who is still waiting, and “solved” is never guessed', async () => {
  const app = await open()
  const one = await app.say('Close ticket 1517')
  assert.match(one.text, /Laura has had no answer/)
  await app.press(one)
  assert.equal(app.ticket(1517).status, 'Closed')
  await app.press(one, 'undo')
  assert.equal(app.ticket(1517).status, 'New')
  const solved = await app.say('Close the solved ones')
  assert.equal(solved.card.button, undefined)
  assert.match(solved.text, /Nothing on a ticket says that it is solved/)
  assert.equal((await app.say('all of them')).card.button!.label, 'Close 3 tickets')
  assert.match((await app.say('Close all tickets')).text, /up to 10 at a time/)
  assert.match((await app.say('Close ticket 1523 tomorrow')).text, /can’t work out “tomorrow”/)
  assert.match((await app.say('Close ticket 1526')).text, /in Spam/)
})

test('a reply says what the order says, holds no internal note, and goes to the reply box alone', async () => {
  const app = await open()
  const sent = app.ticket(1523).thread.length
  const draft = await app.say('Draft a reply to ticket 1523')
  assert.match(draft.card.message!, /^Hi Rohan,\n\nOrder #\d+ was refunded in full/)
  assert.doesNotMatch(draft.card.message!, /5–7|Finance|waiting on the bank/i)
  assert.equal(app.tickets.drafts[1523], undefined)
  await app.press(draft)
  const box = app.tickets.drafts[1523]!
  assert.deepEqual([box.mode, box.to], ['Reply', 'rohan.bhatia@example.com'])
  assert.ok(box.body.startsWith(draft.card.message!) && box.body.length > draft.card.message!.length, 'the sign-off stands under it')
  assert.equal(app.ticket(1523).thread.length, sent, 'nothing was sent')
  assert.match((await app.say('send it')).text, /I don’t send replies myself/)
  assert.equal(app.ticket(1523).thread.length, sent)
  await app.press(draft, 'undo')
  assert.equal(app.tickets.drafts[1523], undefined)

  // Under what somebody has written, which Undo leaves as it was; and not over what was changed since.
  await app.press(await app.say('Reply to ticket 1519 saying we can do 10% off 200 units'))
  const first = app.tickets.drafts[1519]!.body
  const more = await app.say('Reply to ticket 1519 saying the offer is for a month')
  assert.match(more.text, /under what is already written/)
  await app.press(more)
  assert.match(app.tickets.drafts[1519]!.body, /10% off 200 units\.[^]*The offer is for a month\./)
  await app.press(more, 'undo')
  assert.equal(app.tickets.drafts[1519]!.body, first)
  const again = await app.say('Reply to ticket 1519 saying thank you')
  await app.press(again)
  app.tickets.drafts[1519]!.body += ' And more.'
  assert.match((await app.press(again, 'undo'))!.title, /worked on since/)
})

test('a reply from an order that has changed since is not used', async () => {
  const app = await open()
  const draft = await app.say('Draft a reply to ticket 1524')
  assert.match(draft.card.message!, /can still be cancelled/)
  app.commerce.cancelOrder(app.ticket(1524).linkedOrderId!)
  assert.match((await app.press(draft))!.title, /has changed since/)
  assert.equal(app.tickets.drafts[1524], undefined)
  assert.match((await app.say('Draft a reply to ticket 1524')).card.message!, /is cancelled, so it won’t be sent/)
})

test('the advisor’s words hold no promise and no figure that nobody gave', async () => {
  const app = await open()
  const away = globalThis.fetch
  const sent: string[] = []
  const advisor = (request: string) => { globalThis.fetch = (async (_: string, init: { body: string }) => { sent.push(init.body); return new Response(JSON.stringify({ reply: 'Here it is.', speech: 'Here it is.', request }), { status: 200, headers: { 'Content-Type': 'application/json' } }) }) as never }
  try {
    await app.say('Summarize ticket 1523')
    const own = (await app.say('Draft a reply to ticket 1523')).card.message!
    const [number, amount] = [/#\d+/.exec(own)![0], /\$[\d,.]+\d/.exec(own)![0]]
    advisor(`Draft a reply to ticket 1523 saying “Hola Rohan, devolvimos ${amount} del pedido ${number}.”`)
    assert.match((await app.say('write it in Spanish')).card.message!, /^Hola Rohan, devolvimos/)
    // What the customer wrote, and the team's note, stay here.
    assert.doesNotMatch(sent.join(' '), /still don’t see the money|Finance confirms/)
    advisor('Draft a reply to ticket 1523 saying “Hi Rohan, here is a free gift and $50 for the trouble.”')
    assert.match((await app.say('make it friendlier')).text, /What should the reply to Rohan say\?/)
    // Asked for in a certain way, and written without words: the card says what is not in it.
    advisor('Draft a reply to ticket 1523')
    assert.match((await app.say('Draft a sympathetic reply to ticket 1523')).text, /Not in it: “sympathetic”/)
    await app.say('Summarize ticket 1519')
    advisor('Draft a reply to ticket 1519 saying “You can have 5% off if you order 200.”')
    assert.match((await app.say('he can have 5% if he orders 200, tell him nicely')).card.message!, /You can have 5% off if you order 200\./)
    advisor('Assign ticket 1599 to Priya')
    assert.doesNotMatch((await app.say('could somebody look after this')).text, /1599|Priya/)
  } finally { globalThis.fetch = away }
})

/** A ticket somebody wrote just now. `order`: linked to it, by its number. */
function wrote(app: Awaited<ReturnType<typeof open>>, body: string, { customer = 'Zoe Jackson', email = 'zoe@example.com', phone = '', order }: { customer?: string; email?: string; phone?: string; order?: { id: number; orderNumber: string } } = {}): number {
  const id = app.tickets.createTicket({ inboxId: 'support', customer, customerEmail: email, customerPhone: phone, type: '', channel: 'Email', status: 'New', priority: 'Low', assignee: '', tags: [], subject: 'Hello', description: body })
  if (order) app.tickets.linkOrder(id, order)
  return id
}

test('the order a customer names is the one that counts', async () => {
  const app = await open()
  const mine = app.commerce.orders.filter(({ status, pos }) => status === 'Processing' && !pos)
  const zoe = mine.find((order) => app.commerce.ordersForCustomer(order.customer.email).length === 1)!
  const other = mine.find(({ customer }) => customer.email !== zoe.customer.email)!
  const from = { customer: zoe.customer.name, email: zoe.customer.email }
  const strange = await app.say(`Draft a reply to ticket ${wrote(app, `Any news on order ${other.orderNumber}?`, from)}`)
  assert.match(strange.card.message!, new RegExp(`can’t find order ${other.orderNumber}`))
  assert.match(strange.text, /not one of theirs/)
  assert.match((await app.say(`Draft a reply to ticket ${wrote(app, 'Where is my order?', from)}`)).card.message!, new RegExp(zoe.orderNumber))
  // Linked to one, and written about another of theirs.
  const [email] = [...new Map(mine.map(({ customer }) => [customer.email, 0])).keys()].filter((address) => app.commerce.ordersForCustomer(address).length > 1)
  const [wanted, linked] = [app.commerce.ordersForCustomer(email!).find(({ status }) => status === 'Processing')!, app.commerce.ordersForCustomer(email!).find(({ status }) => status !== 'Processing')!]
  const both = await app.say(`Draft a reply to ticket ${wrote(app, `Please cancel order ${wanted.orderNumber}.`, { customer: wanted.customer.name, email, order: linked })}`)
  assert.match(both.card.message!, new RegExp(wanted.orderNumber))
  assert.match(both.text, /linked to another order/)
  assert.equal((await app.say('Show tickets about order 128785')).card.items!.length, 1)
})

test('a reply has somewhere to go, and is not used once somebody has written since', async () => {
  const app = await open()
  assert.match((await app.say(`Draft a reply to ticket ${wrote(app, 'Where is my refund?', { customer: 'Mia Long', email: '', phone: '+1 416 555 0100' })}`)).text, /left no email address.*\+1 416 555 0100/)
  const draft = await app.say('Draft a reply to ticket 1524')
  app.tickets.sendMessage(1524, { mode: 'Reply', to: 'rohan.bhatia@example.com', body: 'Hi Rohan, I have cancelled it.' })
  assert.match((await app.press(draft))!.title, /written on the ticket since/)
  assert.equal(app.tickets.drafts[1524], undefined)
})

test('the reply box: a forward is left alone, a half-written reply is told of, and Undo takes nothing of somebody else’s', async () => {
  const app = await open()
  const { newDraft, withMode } = await import('../../src/service/drafts.ts')
  const box = (id: number, mode: 'Reply' | 'Forward', body: string, to?: string) => { const draft = newDraft(mode, { from: 'support@example.com', customerEmail: app.ticket(id).customerEmail, signature: '\n\nThe team' }); return { ...draft, body: `${body}${draft.body}`, ...(to ? { to } : {}) } }
  // A forward to a colleague waits behind a note.
  app.tickets.drafts[1523] = { ...withMode(box(1523, 'Forward', 'Finance: is this a fraud case?', 'finance@example.com') as never, 'Note', app.ticket(1523).customerEmail), body: 'Ask Priya' } as never
  assert.match((await app.say('Draft a reply to ticket 1523')).text, /A forward is being written/)
  // A reply that was started, behind a note.
  app.tickets.drafts[1521] = { ...withMode(box(1521, 'Reply', 'Dear Rohan, half written') as never, 'Note', app.ticket(1521).customerEmail), body: 'A note' } as never
  assert.match((await app.say('Reply to ticket 1521 saying we can cancel it')).text, /under what is already written/)
  app.tickets.drafts[1519] = box(1519, 'Reply', '', 'boss@example.com') as never
  const other = await app.say('Reply to ticket 1519 saying thank you')
  assert.equal(row(other, 'To')!.value, 'boss@example.com')
  assert.match(other.text, /changed who it goes to/)
  assert.doesNotMatch(other.text, /under what is already written/)
  // Something added after the press, beside the words.
  const draft = await app.say('Draft a reply to ticket 1524')
  await app.press(draft)
  app.tickets.drafts[1524]!.cc = 'boss@example.com'
  assert.match((await app.press(draft, 'undo'))!.title, /worked on since/)
  assert.equal(app.tickets.drafts[1524]!.cc, 'boss@example.com')
})

test('nothing said before is lost by what is said next', async () => {
  const app = await open()
  await app.say('Assign ticket 1519 to Priya')
  const both = await app.say('also close it')
  assert.deepEqual((both.card.button!.act as { to: unknown }).to, { agent: 'Priya Shah', status: 'Closed' })
  await app.say('Assign ticket 1522 to Priya')
  const instead = await app.say('no, close it')
  assert.deepEqual((instead.card.button!.act as { to: unknown }).to, { status: 'Closed' })
  assert.match(instead.text, /takes the place of the card before it/)
  await app.say('Assign ticket 1521 and set it to high priority')
  assert.deepEqual(((await app.say('Priya')).card.button!.act as { to: unknown }).to, { agent: 'Priya Shah', priority: 'High' })
  await app.say('Assign ticket 1520 to Tom')
  assert.match((await app.say('close it')).text, /^Ticket #1520 /)
  assert.match((await app.say('Assign 1519 to Priya and 1520 to Chris')).text, /Ticket #1519[^]*Next: “Assign 1520 to Chris”/)
  for (const said of ['Close ticket 1517. Assign ticket 1519 to Priya.', 'Close ticket 1517 and assign ticket 1519 to Priya']) assert.match((await app.say(said)).text, /^Ticket #1517 .* will be closed[^]*Next: “Assign ticket 1519 to Priya”/i)
  assert.match((await app.say('Cancel order 128785 and close ticket 1524')).text, /Next: “Close ticket 1524”/)
  assert.match((await app.say('Reply to ticket 1523 saying the refund was sent, then close the ticket')).text, /Next: “Close ticket #1523”/)
  await app.say('Close Rohan’s ticket')
  assert.match((await app.say('all of them')).text, /the 4 I listed, and not the other one/)
  await app.say('Draft a reply to ticket 1522')
  assert.match((await app.say('also say sorry')).card.message!, /Which order is it about\?[^]*Sorry\.$/)
  await app.say('Summarize ticket 1524')
  assert.match((await app.say('cancel the order')).text, /#128785/)
  await app.say('Close ticket 1519')
  assert.match((await app.say('no, 1520')).text, /^Ticket #1520 .* will be closed/)
  await app.say('Which tickets are waiting for an answer?')
  assert.deepEqual((await app.say('close the first two')).card.items!.length, 2)
})

test('whom it goes to and whose it is: a colleague is no customer, and two of one name are asked about', async () => {
  const app = await open()
  assert.match((await app.say('Reply to Priya saying I’ll take it from here')).text, /Priya Shah is an agent here/)
  assert.match((await app.say('Which tickets does Rohan have?')).text, /5 tickets from Rohan/)
  wrote(app, 'Hi', { customer: 'Chris Evans', email: 'chris.evans@example.com' })
  for (const said of ['Reassign Chris’s tickets to Priya', 'Show Chris’s tickets']) assert.match((await app.say(said)).text, /Chris Evans, a customer, or Chris Parker, an agent/)
  await at(1521)
  await app.say('Summarize ticket 1514')
  assert.equal(row(await app.say('reply that it is fixed'), 'To')!.value, 'abhinav.marla@example.com')
  assert.match((await app.say('Reply to ticket 1523 with an internal note saying call the bank')).text, /no notes for your team/)
})

test('Undo says what it took back, and gives nothing to an agent who has left', async () => {
  const app = await open()
  const one = await app.say('Assign ticket 1519 to Priya')
  await app.press(one)
  app.tickets.updateTicket(1519, { status: 'Closed' })
  await app.press(one, 'undo')
  assert.equal(one.card.result, 'Taken back: ticket #1519 is with nobody again.')
  assert.equal(app.ticket(1519).status, 'Closed')
  const two = await app.say('Assign ticket 1523 to Priya')
  await app.press(two)
  app.settings.agents.find(({ name }) => name === 'Chris Parker')!.name = 'Christine Parker'
  await app.press(two, 'undo')
  assert.match(two.card.result!, /Chris Parker is not an agent any more/)
  assert.equal(app.ticket(1523).assignee, '')
})

test('the button of a list shows the same tickets, or says that it can’t', async () => {
  const app = await open()
  assert.deepEqual(((await app.say('Show tickets about refunds')).card.button!.act as { query: unknown }).query, { q: 'refund' })
  assert.match((await app.say('Which tickets are overdue?')).text, /The Tickets page has no filter for that/)
  assert.doesNotMatch((await app.say('Show the unassigned tickets')).text, /no filter/)
})

test('who may, and where', async () => {
  const app = await open()
  as(app, 'role-msc-agent')
  assert.match((await app.say('Assign ticket 1519 to Priya')).text, /can’t give tickets to others/)
  assert.equal((await app.say('Assign ticket 1519 to me')).card.button!.label, 'Assign ticket')
  as(app, 'role-mcc-stock-counter', 'Otto')
  for (const said of ['Summarize ticket 1523', 'Close ticket 1523', 'Draft a reply to ticket 1523']) assert.match((await app.say(said)).text, /Your role can’t see tickets/)
  const without = await open()
  await without.goTo('2000293')
  for (const said of ['Summarize ticket 1523', 'Assign ticket 1523 to Priya']) assert.match((await without.say(said)).text, /Service Cloud/)
  const trial = await open({ trial: true })
  assert.doesNotMatch((await trial.say('Summarize ticket 1523')).text, /Rohan/)
})

test('what was changed is there after a reload, and Undo still works', async () => {
  const app = await open()
  const closed = await app.say('Close ticket 1519')
  await app.press(closed)
  await new Promise((ready) => setTimeout(ready, 700))
  assert.ok([...memory.keys()].length)
  const next = await open({ keep: true })
  assert.equal(next.ticket(1519).status, 'Closed')
  await next.press(closed, 'undo')
  assert.equal(next.ticket(1519).status, 'New')
})
