// Journeys, campaigns, text messages and contacts: what a request says (marketingSentences.ts), the answer to a question about
// it, a short message after a card, and what the advisor wrote (src/davinci/jobs/marketing.ts and the three files under it).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { followOn, splitRequests } from '../../src/davinci/followOn.ts'
import { answerJob, jobAsked, maybeJobAsked, withoutInvented } from '../../src/davinci/jobs/ask.ts'
import { campaignAsked, campaignSaid, compareSaid, nameParts, sendAsked, type CampaignNamed } from '../../src/davinci/jobs/campaigns.ts'
import { marketingAsked, type MarketingAsk } from '../../src/davinci/jobs/marketing.ts'
import { peopleSaid } from '../../src/davinci/jobs/people.ts'
import { forSms, textAsked, textCopy, textSaid, type TextAsk } from '../../src/davinci/jobs/textMessage.ts'
import { ctx } from './fixtures.ts'
import { SENTENCES } from './marketingSentences.ts'

/** Monday. */
const NOW = new Date(2026, 11, 28, 11)

// ── The sentences ────────────────────────────────────────────────────────────

const one = (named: CampaignNamed): string => {
  switch (named.by) {
    case 'name': return `[${named.exact && /[—“]/.test(named.name) ? `“${named.name}”` : named.name}]`
    case 'day': return `[day ${named.day}]`
    case 'last': return `[last${named.back ? ` ${named.back + 1}` : ''}]`
    case 'before': return '[the one before]'
    case 'shown': return named.several ? '[them]' : '[it]'
    case 'next': return '[next]'
  }
}
function reading(ask: MarketingAsk): string {
  switch (ask.job) {
    case 'new-text': {
      const { audience, about, message, at, sends, style, unclear } = ask
      return `text to ${audience ? `[${audience}]` : '-'}${about ? ` about [${about}]` : ''}${message ? ` saying [${message}]` : ''}${at ? ` at [${at}]` : ''}${sends ? ' sends' : ''}${style ? ` style: ${style}` : ''}${unclear ? ` unclear: ${unclear}` : ''}`
    }
    case 'tag-contacts': case 'export-contacts': {
      const who = !ask.who ? '-' : ask.who.by === 'shown' ? '[these]' : `[${ask.who.who}]`
      if (ask.job === 'export-contacts') return `export ${who}`
      const tag = ask.tag ? `[${ask.tag}]` : '-'
      return ask.remove ? `untag ${who} ${tag}` : `tag ${who} as ${tag}`
    }
    case 'compare-campaigns': return `compare ${ask.kind} ${ask.which.map(one).join(' ')}${ask.more ? ` more: ${ask.more}` : ''}${ask.mixed ? ' mixed' : ''}`
    default: {
      const verb = { 'pause-campaign': 'pause', 'resume-campaign': 'resume', 'find-campaign': 'look' }[ask.job]
      const which = [...(ask.all ? ['all'] : []), ...ask.which.map(one)].join(' ') || '[]'
      const but = ask.except ? ` except ${ask.except.map(one).join(' ')}` : ask.exceptKind ? ` except ${ask.exceptKind}s` : ''
      return `${verb} ${ask.kind ?? '?'} ${which}${but}${ask.later ? ` later: ${ask.later}` : ''}${ask.unclear ? ` unclear: ${ask.unclear}` : ''}`
    }
  }
}
const read = (said: string): string => {
  const found = marketingAsked(said, NOW)
  return found ? `${found.sure ? '' : 'maybe '}${reading(found.ask)}` : ''
}

for (const [group, rows] of Object.entries(SENTENCES)) {
  test(`${group}: ${rows.length} ways to say it`, () => {
    for (const [said, expected] of rows) assert.equal(read(said), expected, said)
  })
}

test('a request that is another job stays that job', () => {
  for (const [said, job] of [
    ['Mark these as shipped, tracking 555566667777', 'ship-orders'], ['mark order 128874 as shipped', 'ship-orders'], ['cancel order 128785', 'cancel-order'], ['Create a coupon, 20% off until Sunday', 'new-coupon'],
    ['Hide the Glide 350 from the store', 'set-shown'], ['put the Glide 350 at $429', 'set-price'], ['Make a draft order for Northside Tire', 'new-draft'],
  ] as const) assert.equal(jobAsked(said, NOW)?.job, job, said)
  // The talk itself, a page, a coupon one can text: nothing to pause, and no text message.
  for (const said of ['let’s stop here', "let's stop there for now", 'stop the conversation', 'make a coupon i can text to customers 10% off', 'pause my subscription', 'stop talking']) assert.equal(marketingAsked(said, NOW), null, said)
})

test('“send the spring campaign” is about one that is there, and “send a campaign” about a new one', () => {
  assert.deepEqual(sendAsked('Send the Spring Collection campaign now', NOW), { job: 'resume-campaign', kind: 'campaign', which: [{ by: 'name', name: 'Spring Collection' }], sends: true })
  assert.deepEqual(sendAsked('launch the referral journey', NOW), { job: 'resume-campaign', kind: 'journey', which: [{ by: 'name', name: 'referral' }], sends: true })
  for (const said of ['Send a campaign', 'Send me some newsletter tips', 'run a Black Friday campaign', 'launch a new journey', 'send the new campaign', 'How do I send the spring campaign?', 'start']) assert.equal(sendAsked(said, NOW), null, said)
  // Only the account can say whether there is one: without that, a new one is made, as before.
  assert.equal(jobAsked('Send the Spring Collection campaign now', NOW), null)
  assert.equal(jobAsked('Send the email campaign “Spring Collection Preview — First Look”', NOW)?.job, 'resume-campaign')
})

// ── Said in full, and read the same way again ────────────────────────────────

const NAMES = ['Welcome Series — 5-Step Onboarding', 'Mother\'s Day Picks — Gifts She\'ll Love', 'Weekend Only Deal — Shop Before Monday', 'Pause and Reflect', 'New Blog: 10 Ways To Make Your Commute Easier', 'Export my orders', 'Halloween and Veterans Day', 'Flash Sale — 4 Hours Only, 40% Off Sitewide']

test('a request written out in full is read the same way again', () => {
  for (const name of NAMES) {
    for (const kind of ['journey', 'email', 'text'] as const) {
      for (const job of ['pause-campaign', 'resume-campaign', 'find-campaign'] as const) {
        const found = campaignAsked(campaignSaid(job, kind, name), NOW)
        assert.deepEqual(found, { ask: { job, kind, which: [{ by: 'name', name, exact: true }] }, sure: true }, campaignSaid(job, kind, name))
      }
      const [first, second] = [name, 'Win-Back — 90-Day Lapsed Customers']
      assert.deepEqual(campaignAsked(compareSaid(kind, [first, second]), NOW)?.ask, { job: 'compare-campaigns', kind, which: [first, second].map((entry) => ({ by: 'name', name: entry, exact: true })) }, name)
    }
    for (const ask of [{ job: 'tag-contacts', who: null, tag: 'Holiday 2026' }, { job: 'tag-contacts', who: null, tag: null }, { job: 'tag-contacts', who: null, tag: 'VIP', remove: true }, { job: 'tag-contacts', who: null, tag: null, remove: true }, { job: 'export-contacts', who: null }] as const) {
      assert.deepEqual(marketingAsked(peopleSaid(ask, name), NOW), { ask: { ...ask, who: { by: 'said', who: name } }, sure: true }, peopleSaid(ask, name))
    }
  }
  const texts: Array<Partial<TextAsk>> = [
    { audience: 'VIP Members' }, { audience: 'Lapsed 90 Days', about: 'the winter sale' }, { audience: 'VIP Members', message: 'Doors open at 9, come early' }, { audience: 'VIP Members', at: 'Friday at 9am', message: 'We open at 9' },
    { audience: 'High-value customers · over $2,000', about: '20% off this weekend' }, { audience: null, about: 'the new helmets' }, { audience: null, message: 'See you on Friday' }, { audience: 'VIP Members', other: true },
  ]
  for (const text of texts) {
    const ask: TextAsk = { job: 'new-text', audience: null, message: null, about: null, ...text }
    assert.deepEqual(textAsked(textSaid(ask)), { ask, sure: true }, textSaid(ask))
  }
})

test('two names in one are taken apart', () => {
  assert.deepEqual(nameParts('welcome and win-back'), ['welcome', 'win-back'])
  assert.deepEqual(nameParts('welcome, win-back and the birthday'), ['welcome', 'win-back', 'birthday'])
})

// ── The answer to a question ─────────────────────────────────────────────────

test('an answer completes the request it was asked for, and nothing else does', () => {
  const answered = (said: string, slot: string, answer: string, of: string[] = []) => { const ask = answerJob(said, slot, answer, NOW, of); return ask && reading(ask as MarketingAsk) }
  const listed = ['Welcome Series — 5-Step Onboarding', 'Win-Back — 90-Day Lapsed Customers']
  assert.equal(answered('Pause a journey', 'which', 'the welcome one'), 'pause journey [welcome]')
  assert.equal(answered('Pause a journey', 'which', 'the second one', listed), 'pause journey [“Win-Back — 90-Day Lapsed Customers”]')
  assert.equal(answered('Pause a journey', 'which', 'both', listed), 'pause journey [“Welcome Series — 5-Step Onboarding”] [“Win-Back — 90-Day Lapsed Customers”]')
  assert.equal(answered('Pause a journey', 'which', 'actually, pause the birthday journey'), 'pause journey [birthday]')
  assert.equal(answered('Compare the campaigns “Halloween Night Ride” and “x”', 'other', 'the last one'), 'compare email [Halloween Night Ride] [last]')
  assert.equal(answered('Draft a text message', 'audience', 'my lapsed customers'), 'text to [my lapsed customers]')
  assert.equal(answered('Draft a text message saying “We open at 9”', 'audience', 'send it to my VIPs'), 'text to [my VIPs] saying [We open at 9]')
  assert.equal(answered('Draft a text message for “VIP Members”', 'message', 'Doors open at 9 on Saturday'), 'text to [VIP Members] saying [Doors open at 9 on Saturday]')
  assert.equal(answered('Draft a text message for “VIP Members”', 'message', '20% off this weekend'), 'text to [VIP Members] about [20% off this weekend]')
  assert.equal(answered('Tag “VIP Members”', 'tag', 'gold'), 'tag [VIP Members] as [Gold]')
  assert.equal(answered('Tag “VIP Members”', 'tag', 'call it Holiday 2026'), 'tag [VIP Members] as [Holiday 2026]')
  assert.equal(answered('Export contacts', 'who', 'my VIPs'), 'export [my VIPs]')
  // Another request, a question, and what says nothing.
  for (const [said, slot, answer] of [
    ['Pause a journey', 'which', 'How’s revenue this week?'], ['Pause a journey', 'which', 'never mind'], ['Pause a journey', 'which', 'I don’t know'], ['Pause a journey', 'which', 'create a segment'], ['Pause a journey', 'which', 'mark order 128874 as shipped'],
    ['Draft a text message', 'audience', 'refund order 128874'], ['Draft a text message for “VIP Members”', 'message', 'refund order 128874'], ['Draft a text message for “VIP Members”', 'message', 'what do you suggest?'], ['Tag “VIP Members”', 'tag', 'yes'],
  ] as const) assert.equal(answerJob(said, slot, answer, NOW), null, `${said} — ${answer}`)
})

// ── A short message after a card ─────────────────────────────────────────────

test('a short message after a card is about what is on it', () => {
  const journey = 'How is the journey “Welcome Series — 5-Step Onboarding” doing?'
  const campaign = 'How is the email campaign “Halloween Night Ride” doing?'
  const text = 'Draft a text message for “VIP Members”'
  for (const [said, about, meant] of [
    ['pause it', journey, 'Pause the journey “Welcome Series — 5-Step Onboarding”'],
    ['pause it until Monday', journey, 'Pause the journey “Welcome Series — 5-Step Onboarding” until Monday'],
    ['how is it doing?', 'Pause the journey “Welcome Series — 5-Step Onboarding”', journey],
    ['compare it with the win-back one', journey, 'Compare the journey “Welcome Series — 5-Step Onboarding” with the win-back one'],
    ['send it now', campaign, 'Send the email campaign “Halloween Night Ride”'],
    ['launch this journey', journey, 'Send the journey “Welcome Series — 5-Step Onboarding”'],
    ['pause the second one', 'Compare the journeys “Welcome Series — 5-Step Onboarding” and “Win-Back — 90-Day Lapsed Customers”', 'Pause the journey “Win-Back — 90-Day Lapsed Customers”'],
    ['no, the birthday one', 'Pause the journey “Welcome Series — 5-Step Onboarding”', 'Pause the birthday journey'],
    ['actually the abandoned cart one instead', 'Pause the journey “Welcome Series — 5-Step Onboarding”', 'Pause the abandoned cart journey'],
    ['and the birthday one?', journey, 'How is the birthday journey doing?'],
    ['what about the Veterans Day campaign?', campaign, 'How is the Veterans Day campaign doing?'],
    ['only the ones who spent over $100', 'Export “Lapsed 90 Days”', 'Export “Lapsed 90 Days who spent over $100”'],
    ['except the ones in Texas', 'Tag “VIP Members” as “Gold”', 'Tag “VIP Members except the ones in Texas” as “Gold”'],
    ['add the code SAVE20', 'Draft a text message for “VIP Members” about the winter sale', 'Draft a text message for “VIP Members” about the winter sale, the code SAVE20'],
    ['change it to say hello', text, 'Draft a text message for “VIP Members” saying “hello”'],
    ['make it say Doors open at 9', text, 'Draft a text message for “VIP Members” saying “Doors open at 9”'],
    ['for my lapsed customers instead', text, 'Draft a text message for “lapsed customers”'],
    ['with 20% off', text, 'Draft a text message for “VIP Members” about 20% off'],
    ['for Friday at 9am', text, 'Draft a text message for “VIP Members” for Friday at 9am'],
    ['send it', text, 'Send a text message for “VIP Members”'],
    ['make it Platinum', 'Tag “VIP Members” as “Gold”', 'Tag “VIP Members” as “Platinum”'],
    ['compare with the last one', campaign, 'Compare the campaign “Halloween Night Ride” with the last one'],
    ['make it my repeat buyers instead', 'Tag “VIP Members” as “Gold”', 'Tag “my repeat buyers” as “Gold”'],
    ['the same for my repeat buyers', 'Tag “VIP Members” as “Gold”', 'Tag “my repeat buyers” as “Gold”'],
  ] as const) assert.equal(followOn(said, about, () => false), meant, said)
  // Its own request, or about something else.
  for (const said of ['How’s revenue this week?', 'what about the revenue?', 'no thanks', 'no', 'refund order 128874', 'pause the birthday journey', 'thanks']) {
    for (const about of [journey, text, 'Tag “VIP Members” as “Gold”']) assert.equal(followOn(said, about, () => false), said, `${said} after ${about}`)
  }
})

test('the second of two requests is kept for next', () => {
  assert.deepEqual(splitRequests('Pause the welcome journey and compare my last two campaigns', ctx({ onDashboard: false })), { first: 'Pause the welcome journey', next: 'Compare my last two campaigns' })
  assert.deepEqual(splitRequests('Text my VIPs about the new helmets and tag them as Told', ctx({ onDashboard: false })), { first: 'Text my VIPs about the new helmets', next: 'Tag them as Told' })
})

// ── What a draft says ────────────────────────────────────────────────────────

test('a draft claims nothing that was not said', () => {
  const copy = (text: Partial<TextAsk>, audience = 'VIP Members') => textCopy({ message: null, about: null, ...text }, audience).message
  for (const about of ['the winter sale', 'the new helmets', 'Black Friday', 'our store in Austin', 'the summer collection']) {
    assert.doesNotMatch(copy({ about }), /%|\$|\bfree\b|\btoday\b|\btomorrow\b/i, about)
    assert.match(copy({ about }), /\{\{link\}\}/, about)
  }
  assert.equal(copy({ about: '20% off this weekend' }), '20% off this weekend, just for you. Shop now: {{link}}')
  assert.equal(copy({ message: 'we open at 9 on Saturday' }), 'We open at 9 on Saturday.')
  // What was said beside the occasion is in it too.
  assert.equal(copy({ about: 'the winter sale, the code SAVE20' }), 'Our Winter Sale is on. Use code SAVE20. Take a look: {{link}}')
  assert.equal(copy({ about: 'the winter sale at our Austin store' }), 'The winter sale at our Austin store. Take a look: {{link}}')
  assert.equal(copy({ about: 'Black Friday this weekend' }), 'Black Friday is here this weekend. See the offers: {{link}}')
  // Characters that make a text more than twice as long are written plainly.
  assert.equal(forSms('It’s here — “new” gear…'), 'It\'s here - "new" gear...')
})

// ── What the advisor wrote ───────────────────────────────────────────────────

test('the advisor names no campaign, tag or discount that nobody mentioned', () => {
  const clean = (text: string, said: string, talk = said) => withoutInvented(text, { said, talk, facts: 'Last campaign: "Halloween Night Ride"' }, NOW)
  assert.equal(clean('Pause the welcome journey', 'pausa la serie welcome'), 'Pause the welcome journey')
  assert.equal(clean('Pause the Halloween campaign', 'stop that thing going out'), 'Pause a campaign')
  assert.equal(clean('Draft a text message for my VIPs about 20% off', 'write my VIPs an sms'), 'Draft a text message for “my VIPs”')
  assert.equal(clean('Draft a text message for my VIPs about 20% off', 'sms an meine VIPs, 20% Rabatt'), 'Draft a text message for my VIPs about 20% off')
  // New words for a text are its own to write; a promise in them is not.
  const funny = 'Draft a text message for my VIPs saying “You get first pick. Go wild.”'
  assert.equal(clean(funny, 'make it funnier'), funny)
  // In another language too: a merchant who asks for Spanish may not read it.
  for (const promise of ['Envío gratis para ti', 'La venta termina hoy', 'Ein Geschenk für dich', 'Un cadeau pour toi']) assert.equal(clean(`Draft a text message for my VIPs saying “${promise}”`, 'write it in their language'), 'Draft a text message for “my VIPs” with other words')
  assert.equal(clean('Draft a text message for my VIPs saying “Empezó la venta de invierno”', 'about the winter sale, in Spanish'), 'Draft a text message for my VIPs saying “Empezó la venta de invierno”')
  for (const promise of ['Free shipping for you', 'Only 24 hours left', 'See you on Friday', 'Use code HAPPY']) assert.equal(clean(`Draft a text message for my VIPs saying “${promise}”`, 'make it funnier'), 'Draft a text message for “my VIPs” with other words', promise)
  assert.equal(clean('Draft a text message for my VIPs saying “Free shipping for you”', 'say free shipping, but nicer'), 'Draft a text message for my VIPs saying “Free shipping for you”')
  assert.equal(clean('Tag my VIPs as Gold', 'put a label on my best people'), 'Tag “my VIPs”')
  assert.equal(clean('Tag my VIPs as Gold', 'etiqueta mis VIP como gold'), 'Tag my VIPs as Gold')
})

test('a request nobody could read as a job stays the advisor’s', () => {
  for (const said of ['How do I pause a journey?', 'Should I text my customers?', 'What is a good open rate?', "don't pause the welcome journey", 'Why did my last campaign do badly?']) {
    assert.equal(jobAsked(said, NOW) ?? maybeJobAsked(said), null, said)
  }
})
