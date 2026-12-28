// Journeys, campaigns, texts and contacts as the app runs them (src/composables/useDaVinciCampaigns.ts and
// useDaVinciContacts.ts): asking changes nothing, the button does what the card says, Undo takes back exactly that and never
// what somebody changed since, the figures are the reports' own, and a role or a plan that may not is told so.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { as, memory, nextTick, open, type App } from './shopApp.ts'

const { clickRate, formatRate, openRate } = await import('@/marketing/campaignRates')
const { useTextAudiences } = await import('@/composables/useTextAudiences')

const WELCOME = 1
const SPRING = 'Spring Collection Preview — First Look'
/** The day after today's end, for what is kept for a day only. */
const YESTERDAY = '2020-01-01'

/** Everything these jobs can change. */
const state = ({ campaigns, sms, contacts, cdp }: App) => JSON.stringify([campaigns.journeys, campaigns.campaigns, sms.smsCampaigns, contacts.tagChanges, cdp.tags])
const journey = ({ campaigns }: App, id: number) => campaigns.journeys.find((entry) => entry.id === id)!
const campaign = ({ campaigns }: App, name: string) => campaigns.campaigns.find((entry) => entry.name === name)!
const withTag = ({ contacts }: App, tag: string) => contacts.contacts.filter(({ tags }) => tags.includes(tag)).map(({ id }) => id)
/** A card from the conversation the browser kept, after a reload. */
const kept = <T extends { held?: unknown }>(answer: T): T => ({ ...answer, held: JSON.parse(JSON.stringify(answer.held)) })
const row = (answer: Awaited<ReturnType<App['say']>>, label: string) => answer.card.rows?.find((entry) => entry.label === label)?.value

// ── Pausing ──────────────────────────────────────────────────────────────────

test('a journey is paused by the press and not before, stays so after a reload, and Undo puts it on again', async () => {
  const app = await open()
  const before = state(app)
  const answer = await app.say('Pause the welcome journey')
  assert.equal(state(app), before, 'asking changes nothing')
  const { name, enrolled, completed } = journey(app, WELCOME)
  assert.equal(answer.card.title, name)
  assert.equal(row(answer, 'Still in it'), (enrolled - completed).toLocaleString('en-US'))
  assert.match(answer.text, /press Pause journey/)
  assert.equal(await app.press(answer), null)
  assert.deepEqual([journey(app, WELCOME).status, answer.card.state, answer.card.statuses], ['Paused', 'done', [{ status: 'Paused', type: 'campaign' }]])
  assert.deepEqual(app.campaigns.journeys.filter(({ status }) => status === 'Paused').length, JSON.parse(before)[0].filter(({ status }: { status: string }) => status === 'Paused').length + 1, 'and no other')
  await nextTick()
  const later = await open({ keep: true })
  assert.equal(journey(later, WELCOME).status, 'Paused')
  assert.equal(await later.press(kept(answer), 'undo'), null)
  assert.equal(journey(later, WELCOME).status, 'Active')
})

test('a scheduled campaign becomes a draft, and Undo gives it its day back', async () => {
  const app = await open()
  const { sentDate } = campaign(app, SPRING)
  const before = state(app)
  const answer = await app.say('Pause the spring collection campaign')
  assert.equal(state(app), before)
  assert.match(answer.text, /draft/)
  await app.press(answer)
  assert.deepEqual([campaign(app, SPRING).status, answer.card.result], ['Draft', 'It is a draft again and won’t go out.'])
  await app.press(answer, 'undo')
  assert.deepEqual([campaign(app, SPRING).status, campaign(app, SPRING).sentDate, answer.card.state], ['Scheduled', sentDate, 'undone'])
  assert.equal(state(app), before, 'as it was')
})

test('all that are scheduled, emails and texts, in one press; one that has gone out meanwhile is left', async () => {
  const app = await open()
  const waiting = [...app.campaigns.campaigns, ...app.sms.smsCampaigns].filter(({ status }) => status === 'Scheduled').map(({ name }) => name)
  const answer = await app.say('Pause all scheduled campaigns')
  assert.deepEqual(answer.card.items!.map(({ title }) => title).sort(), [...waiting].sort())
  campaign(app, SPRING).status = 'Sent'
  await app.press(answer)
  assert.match(answer.card.result!, new RegExp(`^${waiting.length - 1} are paused\\. “${SPRING}” went out`))
  assert.equal(campaign(app, SPRING).status, 'Sent')
  assert.ok(![...app.campaigns.campaigns, ...app.sms.smsCampaigns].some(({ status }) => status === 'Scheduled'))
  await app.press(answer, 'undo')
  assert.deepEqual([...app.campaigns.campaigns, ...app.sms.smsCampaigns].filter(({ status }) => status === 'Scheduled').map(({ name }) => name), waiting.filter((name) => name !== SPRING))
})

test('Undo never sends: not once the day has passed, and not over a change made since', async () => {
  const app = await open()
  const late = await app.say('Pause the spring collection campaign')
  await app.press(late)
  const act = late.card.button!.act as { of: Array<{ was: { sentDate: string | null } }> }
  act.of[0]!.was.sentDate = YESTERDAY
  assert.ok(await app.press(late, 'undo'))
  assert.equal(campaign(app, SPRING).status, 'Draft')
  const changed = await app.say('Pause the welcome journey')
  await app.press(changed)
  app.campaigns.setJourneyStatus(WELCOME, 'Active')
  assert.ok(await app.press(changed, 'undo'))
  assert.equal(journey(app, WELCOME).status, 'Active')
})

test('what can’t be paused is said, and gets no button that would', async () => {
  const app = await open()
  for (const [said, why] of [
    ['pause the black friday campaign', /nothing left to pause/], ['pause the referral journey', /is a draft, so nobody is in it/], ['pause the VIP upgrade journey', /is paused already/],
    ['pause the abandoned cart campaign', /can’t be stopped any more/], ['pause the unicorn journey', /can’t find a journey called “unicorn”/], ['Pause the welcome journey until Monday', /until Monday/],
  ] as const) {
    const answer = await app.say(said)
    assert.match(answer.text, why, said)
    if (!/until/.test(said)) assert.notEqual(answer.card?.button?.does, 'confirm', said)
  }
})

test('sending and switching on happen on their own page', async () => {
  const app = await open()
  const before = state(app)
  for (const [said, opens] of [['Send the Spring Collection campaign now', 'Open campaign'], ['launch the referral journey', 'Open journey'], ['Resume the VIP Upgrade journey', 'Open journey'], ['send the customer feedback survey', 'Open draft']] as const) {
    const answer = await app.say(said)
    assert.deepEqual([answer.lane, answer.card.button!.does, answer.card.button!.label], ['job', 'open', opens], said)
  }
  assert.equal(state(app), before)
  // Where there is none of that name, a new one is drafted, as before.
  assert.equal(app.plan('Run a Black Friday campaign').lane, 'intent')
  assert.equal(app.plan('Launch the winter clearance campaign').lane, 'intent')
})

// ── Side by side ─────────────────────────────────────────────────────────────

test('two campaigns side by side show their report’s own figures', async () => {
  const app = await open()
  const [last, before] = app.campaigns.campaigns.filter(({ status, metrics }) => status === 'Sent' && metrics.sent > 0).sort((a, b) => b.sentDate!.localeCompare(a.sentDate!))
  const answer = await app.say('Compare my last two campaigns')
  const { columns, rows } = answer.card.compare!
  assert.deepEqual(columns.map(({ title }) => title), [last!.name, before!.name])
  const of = (label: string) => rows.find((entry) => entry.label === label)!
  assert.deepEqual(of('Sent').values, [last!, before!].map(({ metrics }) => metrics.sent.toLocaleString('en-US')))
  assert.deepEqual(of('Opened').values, [last!, before!].map(({ metrics }) => formatRate(openRate(metrics))))
  assert.deepEqual(of('Clicked').values, [last!, before!].map(({ metrics }) => formatRate(clickRate(metrics))))
  assert.deepEqual(of('Revenue').values, [last!, before!].map(({ metrics }) => `$${Math.round(metrics.revenue).toLocaleString('en-US')}`))
  assert.equal(of('Opened').best, openRate(last!.metrics) > openRate(before!.metrics) ? 0 : 1)
  assert.equal(of('Sent').best, undefined, 'more sent is not better')
  // Each head opens its own report.
  assert.deepEqual(columns.map(({ act }) => act.kind === 'open-page' && act.params), [last!, before!].map(({ id }) => ({ id: String(id) })))
})

test('two that did the same are not told apart, and the last text has its own figures', async () => {
  const app = await open()
  const nothing = await app.say('Compare the referral journey with the SMS opt-in journey')
  assert.match(nothing.text, /Neither has brought in any revenue/)
  const last = app.sms.smsCampaigns.filter(({ status }) => status === 'Sent').sort((a, b) => b.sentDate!.localeCompare(a.sentDate!))[0]!
  const text = await app.say('How many people got my last text campaign?')
  assert.match(text.text, new RegExp(`“${last.name}” went out on .* to ${last.sent.toLocaleString('en-US')} contacts`))
})

// ── A text message ───────────────────────────────────────────────────────────

test('a text is saved as a draft for the audience on the card, never sent, and Undo removes it', async () => {
  const app = await open()
  const before = state(app)
  const answer = await app.say('Draft a text message for my VIPs saying “We open at 9 on Saturday”')
  assert.equal(state(app), before)
  assert.match(answer.card.message!, /We open at 9 on Saturday\. .*STOP/)
  const to = useTextAudiences().value.find(({ name }) => row(answer, 'To')!.startsWith(`${name}, `))!
  assert.equal(row(answer, 'To'), `${to.name}, ${to.count.toLocaleString('en-US')} contacts`, 'as many as its page says')
  await app.press(answer)
  const saved = app.sms.smsCampaigns.find(({ message }) => message === 'We open at 9 on Saturday.')!
  assert.deepEqual([saved.status, saved.audience, saved.sent, saved.optOutConfirmed, saved.sentDate], ['Draft', to.name, 0, false, null])
  assert.deepEqual(answer.card.link?.act, { kind: 'open-page', routeName: 'CreateSmsCampaign', query: { id: String(saved.id) } })
  const again = await app.say('send it')
  assert.match(again.text, /saved as a draft\. Open it to send or schedule it/)
  assert.equal(again.card.button!.does, 'open')
  await app.press(answer, 'undo')
  assert.equal(state(app), before)
})

test('asked for other words and given none, it says that the text is the same', async () => {
  const app = await open()
  await app.say('Draft a text message for my VIPs')
  const again = await app.say('Draft a text message for my VIPs')
  assert.match(again.text, /same text as before/)
  assert.doesNotMatch((await app.say('Draft a text message for my VIPs about the winter sale')).text, /same text as before/)
})

test('a draft somebody has worked on since is not removed', async () => {
  const app = await open()
  const answer = await app.say('Draft a text message for my VIPs')
  await app.press(answer)
  const { id } = app.sms.smsCampaigns.find(({ name }) => name === answer.card.title)!
  app.sms.getSmsCampaign(id)!.message = 'Something better'
  assert.match((await app.press(answer, 'undo'))!.title, /has changed since/)
  assert.ok(app.sms.getSmsCampaign(id))
})

test('a text for everyone goes to those who agreed to texts, and never to one person', async () => {
  const app = await open()
  const everyone = await app.say('Text all my customers about the winter sale')
  assert.match(everyone.text, /only to people who agreed to get texts, so it is for “SMS Opted-In”/)
  assert.match((await app.say('text the customer about order 128870')).text, /not for one person/)
  // Fewer than a whole list, or by a tag: never the whole of something near it.
  for (const [said, why] of [['draft a text for people in Texas', /can’t use “Texas” to pick contacts/], ['text my VIPs in Texas about the winter sale', /can’t use “Texas” to pick contacts/], ['text everyone tagged VIP about the winter sale', /not to a tag such as “VIP”/]] as const) {
    const answer = await app.say(said)
    assert.match(answer.text, why, said)
    assert.equal(answer.card, undefined, said)
  }
})

// ── Contacts ─────────────────────────────────────────────────────────────────

test('a tag goes on those who do not have it, stays for the day, and Undo takes it off no one else', async () => {
  const app = await open()
  const had = withTag(app, 'VIP')
  const listed = app.cdp.tags.find(({ name }) => name === 'VIP')!.count
  const answer = await app.say('Tag everyone who spent over $2,000 as VIP')
  assert.deepEqual(withTag(app, 'VIP'), had, 'asking changes nothing')
  const all = Number(row(answer, 'Contacts')!.replace(/,/g, '')), have = Number(row(answer, 'Have it already')!.replace(/,/g, ''))
  assert.equal(answer.card.button!.label, `Tag ${(all - have).toLocaleString('en-US')} contacts`)
  await app.press(answer)
  assert.equal(withTag(app, 'VIP').length, had.length + all - have)
  assert.equal(app.cdp.tags.find(({ name }) => name === 'VIP')!.count, listed + all - have, 'the Tags page counts them too')
  await nextTick()
  const later = await open({ keep: true })
  assert.equal(withTag(later, 'VIP').length, had.length + all - have, 'after a reload')
  await later.press(kept(answer), 'undo')
  assert.deepEqual(withTag(later, 'VIP'), had, 'whoever had it before still has it')
})

test('a new tag is in the list of tags once it is used, and gone again with Undo', async () => {
  const app = await open()
  const before = state(app)
  const answer = await app.say('Tag my VIPs as Holiday 2026')
  assert.equal(row(answer, 'Tag'), 'Holiday 2026 (new)')
  assert.equal(state(app), before)
  await app.press(answer)
  const size = Number(row(answer, 'Contacts')!.replace(/,/g, ''))
  assert.deepEqual([withTag(app, 'Holiday 2026').length, app.cdp.tags.find(({ name }) => name === 'Holiday 2026')!.count], [size, size])
  await app.press(answer, 'undo')
  assert.equal(state(app), before)
  assert.equal(withTag(app, 'Holiday 2026').length, 0)
})

test('tomorrow the demo company’s contacts are as they came', async () => {
  const app = await open()
  await app.press(await app.say('Tag my VIPs as Holiday 2026'))
  await nextTick()
  for (const [key, value] of memory) if (key.includes('tag-changes')) memory.set(key, value.replace(/"day":"[\d-]+"/g, `"day":"${YESTERDAY}"`))
  const next = await open({ keep: true })
  assert.equal(withTag(next, 'Holiday 2026').length, 0)
  assert.ok(!next.cdp.tags.some(({ name }) => name === 'Holiday 2026'))
})

test('contacts can be picked by a tag, and a tag comes off everyone who has it', async () => {
  const app = await open()
  const vips = withTag(app, 'VIP').length
  const file = await app.say('Export everyone tagged VIP')
  assert.deepEqual([file.card.subtitle, file.card.figure!.value], ['Tagged VIP', vips.toLocaleString('en-US')])
  assert.match((await app.say('export contacts with the tag Unicorn')).text, /No contact here has a tag called “Unicorn”/)
  const off = await app.say('remove the VIP tag from everyone who has it')
  assert.equal(off.card.button!.label, `Untag ${vips.toLocaleString('en-US')} contacts`)
  await app.press(off)
  assert.equal(withTag(app, 'VIP').length, 0)
  await app.press(off, 'undo')
  assert.equal(withTag(app, 'VIP').length, vips)
})

test('an export holds exactly the people on the card, and nothing leaves when they have changed', async () => {
  const app = await open()
  const files: Array<{ name: string; text: string }> = []
  let blob: Blob | null = null
  const link = { href: '', download: '', click() { void blob!.text().then((text) => files.push({ name: link.download, text })) } }
  Object.assign(globalThis, { document: { createElement: () => link } })
  const made = URL.createObjectURL
  URL.createObjectURL = (given) => { blob = given as Blob; return 'blob:test' }
  try {
    const answer = await app.say('Export my lapsed buyers')
    const size = Number(answer.card.figure!.value.replace(/,/g, ''))
    assert.equal(files.length, 0)
    await app.press(answer)
    await new Promise((done) => setTimeout(done, 20))
    const [head, ...lines] = files[0]!.text.split('\n')
    assert.deepEqual([files[0]!.name, lines.length], [row(answer, 'File'), size])
    assert.match(head!, /Email/)
    // The number on the card is no longer true: asked again before anything leaves.
    const stale = await app.say('Export my lapsed buyers')
    ;(stale.card.button!.act as { print: string }).print = 'others'
    assert.match((await app.press(stale))!.sub!, /Nothing was downloaded/)
    assert.equal(files.length, 1)
  } finally {
    URL.createObjectURL = made
    delete (globalThis as { document?: unknown }).document
  }
})

test('“them” are the people of the card before, and a condition nobody can look up is never dropped', async () => {
  const app = await open()
  await app.say('Export my lapsed buyers')
  const tagged = await app.say('tag them as Asleep')
  assert.equal(tagged.card.subtitle, 'Lapsed 90 Days')
  for (const said of ['export people in Texas', 'tag my VIPs in Texas as Texan']) {
    const answer = await app.say(said)
    assert.match(answer.text, /Texas/, said)
    assert.equal(answer.card, undefined, said)
  }
})

// ── What the review of 28 December 2026 found ───────────────────────────────

test('all but one, both of a name, and the journeys of “everything”', async () => {
  const app = await open()
  const titles = async (said: string) => { const { card } = await app.say(said); return card.items?.map(({ title }) => title) ?? [card.title] }
  const journeys = app.campaigns.journeys.filter(({ status }) => status === 'Active').map(({ name }) => name)
  assert.deepEqual(await titles('Pause all but the welcome journey'), journeys.filter((name) => !/^Welcome/.test(name)))
  assert.ok((await titles('Pause both spring campaigns')).every((name) => /^Spring/.test(name)))
  assert.ok(!(await titles('Pause all campaigns but not the text')).includes('New Arrivals Drop'))
  assert.match((await app.say('Pause all journeys except the unicorn one')).text, /can’t find “unicorn”, so I have not picked any/)
  await app.say('Pause everything')
  assert.deepEqual((await app.say('the journeys')).card.items!.map(({ title }) => title), journeys)
  await app.say('Pause everything')
  const both = await app.say('both')
  await app.press(both)
  assert.equal(both.card.link, undefined, 'there is no one page for journeys, emails and texts')
  assert.ok(!app.campaigns.journeys.some(({ status }) => status === 'Active'))
})

test('Undo leaves alone what somebody has worked on since, and says how it stands', async () => {
  const app = await open()
  const text = await app.say('Pause the new arrivals text')
  await app.press(text)
  const draft = app.sms.smsCampaigns.find(({ name }) => name === 'New Arrivals Drop')!
  app.sms.updateSmsCampaign(draft.id, { message: 'Our new boots are 90% off, ask Sam if' } as never)
  assert.match((await app.press(text, 'undo'))!.sub!, /stays a draft: somebody has worked on it since/)
  assert.equal(app.sms.getSmsCampaign(draft.id)!.status, 'Draft')
  const all = await app.say('Pause all journeys')
  await app.press(all)
  app.campaigns.setJourneyStatus(WELCOME, 'Active')
  await app.press(all, 'undo')
  assert.match(all.card.result!, /Taken back: \d are on again\. “Welcome Series — 5-Step Onboarding” is running already\./)
  // Called something else by now: it is paused under no name but its own.
  const older = await app.say('Pause the birthday journey')
  journey(app, 5).name = 'Birthday 2027'
  assert.match((await app.press(older))!.sub!, /is called “Birthday 2027” now/)
  assert.equal(journey(app, 5).status, 'Active')
})

test('a card is pressed for the people it was made for, and a tag moves nobody from one list to another', async () => {
  const app = await open()
  const list = async () => ((await app.say('Export the VIP Customer Circle list')).card.button!.act as { print: string }).print
  const before = await list()
  const older = await app.say('Tag everyone tagged Loyal as Friends')
  // As many as before, and others.
  const [a, b] = [withTag(app, 'Loyal')[0]!, app.contacts.contacts.find(({ tags }) => !tags.includes('Loyal'))!.id]
  app.contacts.updateContact(a, { tags: [] })
  app.contacts.updateContact(b, { tags: ['Loyal'] })
  assert.match((await app.press(older))!.title, /have changed since/)
  assert.equal(withTag(app, 'Friends').length, 0)
  await app.press(await app.say('Remove the VIP tag from everyone'))
  assert.equal(await list(), before, 'the same 312 are on it')
})

test('changes of one tag are taken back in their order, and the Tags page follows the contacts', async () => {
  const app = await open()
  const gold = () => [withTag(app, 'Gold').length, app.cdp.tags.find(({ name }) => name === 'Gold')?.count]
  const on = await app.say('Tag my VIPs as Gold')
  await app.press(on)
  const off = await app.say('Remove the tag Gold from High Value Customers')
  await app.press(off)
  assert.match((await app.press(on, 'undo'))!.sub!, /Take back the later change first/)
  await app.press(off, 'undo')
  await app.press(on, 'undo')
  assert.deepEqual(gold(), [0, undefined])
  const [first, second] = [await app.say('Tag my VIPs as Gold'), await app.say('Tag my repeat buyers as Gold')]
  await app.press(first)
  assert.match((await app.press(second))!.title, /have changed since/, 'some of them got it from the first')
  // Another name on the Tags page: the contacts follow, and the card has nothing to take back.
  app.cdp.updateTag(app.cdp.tags.find(({ name }) => name === 'Gold')!.id, 'Best')
  assert.equal(app.cdp.tags.find(({ name }) => name === 'Best')!.count, withTag(app, 'Best').length)
  await app.press(first, 'undo')
  assert.match(first.card.result!, /none of them has the tag “Gold” any more/)
  // Spelled as it was said, before one that only sounds the same.
  app.cdp.addTag('high_value')
  assert.equal(row(await app.say('Tag my VIPs as High Value'), 'Tag'), 'High Value')
})

test('who is meant: by the whole name, by what they did, and never by half of what was said', async () => {
  const app = await open()
  const subtitle = async (said: string) => (await app.say(said)).card?.subtitle
  assert.equal(await subtitle('Export Win-Back Segment'), 'Win-Back Segment')
  assert.equal(await subtitle('Export the Master Subscriber List'), 'Master Subscriber List')
  assert.equal(await subtitle('Export the Product Announcements list'), 'Product Announcements')
  assert.equal(await subtitle('Export the newsletter list'), 'Newsletter Subscribers')
  // Everyone who fits, as All Contacts counts them.
  const over = app.contacts.contacts.filter(({ revenue, accountId }) => !accountId && Number(revenue) > 2000).length
  assert.equal((await app.say('Export everyone who spent over $2,000')).card.figure!.value, over.toLocaleString('en-US'))
  const [vips, repeat, either, rest] = [await app.say('Export my VIPs'), await app.say('Export my repeat buyers'), await app.say('Export my VIPs and repeat buyers'), await app.say('Export everyone except my VIPs')]
    .map(({ card }) => Number(card.figure!.value.replace(/,/g, '')))
  assert.ok(either! >= Math.max(vips!, repeat!) && either! <= vips! + repeat!)
  assert.equal(rest, app.contacts.contacts.length - vips!)
  assert.match((await app.say('Tag lapsed customers in Texas as Texan')).text, /can’t use “Texas”/)
  // Those of a segment that was only drafted are in no list yet.
  await app.say('Create a segment of customers who spent over $700')
  assert.match((await app.say('Draft a text for them')).text, /there is none for/)
})

test('an answer is one of those that were listed, and a new request is no answer', async () => {
  const app = await open()
  const five = await app.say('Tag Olivia Murphy as Gold')
  const mails = five.chips.map(({ label }) => label)
  assert.match(five.speech!, new RegExp(mails[1]!.replace(/\./g, '\\.')), 'said aloud too')
  assert.equal(row(await app.say('the second one'), 'Email'), mails[1])
  await app.say('Tag Olivia Murphy as Gold')
  assert.equal(row(await app.say(mails[2]!), 'Email'), mails[2])
  await app.say('Tag Olivia Murphy as Gold')
  assert.match((await app.say('all of them')).card.button!.label, /^Tag \d contacts$/)
  const which = await app.say('Tag my VIPs')
  assert.equal(row(await app.say('the first one'), 'Tag'), which.chips[0]!.label)
  await app.say('Tag my VIPs')
  assert.match((await app.say('Tag Olivia Murphy as VIP')).text, /Which one is it/)
  await app.say('Draft a text for my VIPs')
  await app.say('Change the words of the text')
  assert.match((await app.say('Take 20% off this weekend')).card.message!, /: Take 20% off this weekend\. /)
})

test('a text in Spanish waits for the advisor’s words, and says so when it has none', async () => {
  const app = await open()
  const text = await app.say('Draft a text message for my VIPs about the winter sale in Spanish')
  assert.match(text.text, /Not in it: “in Spanish”\. Give me the words/)
  assert.doesNotMatch(text.card.message!, /Spanish/)
  assert.equal(text.card.button!.label, 'Save as draft')

  // With an advisor that answers.
  const away = globalThis.fetch
  const asked: string[] = []
  const advisor = (request: string) => { globalThis.fetch = (async (_: string, init: { body: string }) => { asked.push(init.body); return new Response(JSON.stringify({ reply: 'Here it is.', speech: 'Here it is.', request }), { status: 200, headers: { 'Content-Type': 'application/json' } }) }) as never }
  try {
    advisor('Draft a text message for my VIPs saying “Empezó la venta de invierno. Mira: {{link}}”')
    assert.match((await app.say('Draft a text message for my VIPs about the winter sale in Spanish')).card.message!, /: Empezó la venta de invierno\. Mira: \S+ Text STOP/)
    // Whatever else the sentence is about: "lapsed customers" are a segment too.
    advisor('Draft a text message for my lapsed customers saying “New helmets. Your head will thank you: {{link}}”')
    assert.match((await app.say('Draft a funny text for my lapsed customers about the new helmets')).card.message!, /Your head will thank you/)
    // A code nobody mentioned: the app's own words, and what is missing is said.
    advisor('Draft a text message for my VIPs saying “Dieses Wochenende 20% Rabatt mit dem Code VIP20: {{link}}”')
    const german = await app.say('Draft a text message for my VIPs about 20% off this weekend in German')
    assert.match(german.text, /Not in it: “in German”/)
    assert.match(german.card.message!, /20% off this weekend/)
    assert.doesNotMatch(german.card.message!, /VIP20/)
    assert.equal(asked.length, 3)
  } finally { globalThis.fetch = away }
})

test('a draft that was taken back is offered nowhere any more', async () => {
  const app = await open()
  const draft = await app.say('Draft a text message for my VIPs about the winter sale')
  await app.press(draft)
  const again = await app.say('send it')
  await app.press(draft, 'undo')
  assert.deepEqual([again.card.button, again.card.result], [undefined, 'The draft was removed.'])
})

// ── Who may, and where ───────────────────────────────────────────────────────

test('a role that may not is told so, on the question and on an older card', async () => {
  const app = await open()
  const [pause, tag, text, file] = [await app.say('Pause the welcome journey'), await app.say('Tag my VIPs as Gold'), await app.say('Draft a text message for my VIPs'), await app.say('Export my lapsed buyers')]
  const before = state(app)
  as(app, 'role-mcc-stock-counter')
  for (const [said, why] of [['Pause the welcome journey', /role can’t see journeys/], ['Compare my last two campaigns', /role can’t see campaigns/], ['Draft a text message for my VIPs', /role can’t create campaigns/], ['Export my lapsed buyers', /role can’t see contacts/], ['Tag my VIPs as Gold', /role can’t see contacts/]] as const) {
    const answer = await app.say(said)
    assert.match(answer.text, why, said)
    assert.equal(answer.card, undefined, said)
  }
  for (const older of [pause, tag, text, file]) assert.match((await app.press(older))!.title, /role can’t/)
  // Somebody who sees more than they may change.
  as(app, 'role-mmc-campaign-manager', 'Cam Campaigns')
  assert.match((await app.say('Compare my last two campaigns')).text, /opened|brought in/)
  assert.match((await app.say('Tag my VIPs as Gold')).text, /role can’t change contacts/)
  as(app, 'role-mmc-audience-manager', 'Ada Audience')
  assert.match((await app.say('Pause the welcome journey')).text, /role can’t pause/)
  assert.equal(state(app), before)
})

test('text messages follow the plan, and a new account starts with nothing to pause, compare or export', async () => {
  const commerce = await open()
  await commerce.goTo('2000295')
  const answer = await commerce.say('Draft a text message for my VIPs')
  assert.match(answer.text, /not part of this account’s plan/)
  assert.equal(answer.card.button!.label, 'See plans')
  assert.ok(!(await commerce.say('Pause all scheduled campaigns')).card.items!.some(({ subtitle }) => /Text/.test(subtitle)), 'nor are they offered elsewhere')
  const trial = await open({ trial: true })
  for (const said of ['Pause the welcome journey', 'Pause all scheduled campaigns', 'Compare my last two campaigns', 'Export my contacts', 'Tag my VIPs as Gold', 'Draft a text message for my VIPs']) {
    const nothing = await trial.say(said)
    assert.doesNotMatch(nothing.text, /\d{2,}|Welcome Series|Scooter/, `${said}: ${nothing.text}`)
    assert.notEqual(nothing.card?.button?.does, 'confirm', said)
  }
})
