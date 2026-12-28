// The ticket jobs in the real app: what is found, what a press does and what Undo takes back.
import { test } from 'node:test'
import assert from 'node:assert/strict'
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
  assert.equal(about, 'Summarize ticket #1523')
  for (const { value } of chips) assert.ok(jobAsked(value, new Date()), value)
  assert.match((await app.say('Summarize ticket 1599')).text, /can’t find ticket #1599/)
  assert.equal(app.everything(), before)
})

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
  assert.match(list.text, new RegExp(`There are ${waiting.length} tickets waiting for an answer`))
  assert.deepEqual((list.card.button!.act as { query: unknown }).query, { status: ['New', 'Open'] })
  const them = await app.say('assign them to Priya')
  assert.match(them.text, new RegExp(`the 4 I listed, and not the other ${waiting.length - 4}`))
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
