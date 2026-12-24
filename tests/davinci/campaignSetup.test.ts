// The campaign Da Vinci sets up from a request, as the app's own stores run it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
}
const window = Object.assign(new EventTarget(), { localStorage })
setMaxListeners(0, window)
Object.assign(globalThis, { window, localStorage })

const { createPinia, setActivePinia } = await import('pinia')
const { useCampaignsStore } = await import('@/stores/useCampaigns')
const { useDaVinciOnboardingStore } = await import('@/stores/useDaVinciOnboarding')
const { useDaVinciCampaignOnboarding } = await import('@/composables/useDaVinciCampaignOnboarding')

const ACCOUNT = '2000290'
const open = () => {
  memory.clear()
  setActivePinia(createPinia())
  return { campaigns: useCampaignsStore(), session: useDaVinciOnboardingStore(), daVinci: useDaVinciCampaignOnboarding() }
}
type App = ReturnType<typeof open>
const draftOf = (response: ReturnType<App['daVinci']['createDraft']>) => {
  const card = response.cards![0]!
  assert.ok(card.type === 'campaign')
  return card.props
}
/** Asks for a Black Friday campaign and makes its draft. */
const blackFriday = (app: App) => {
  app.daVinci.requestCampaign(ACCOUNT, 'Run a Black Friday campaign to promote an offer to VIP customers')
  return draftOf(app.daVinci.createDraft()).draftId!
}
const send = (app: App, id: number) =>
  app.campaigns.updateCampaignDraft(id, { ...app.campaigns.getCampaign(id)!.config!, scheduleMethod: 'send_now' }, true)

test('a new request after a draft was opened makes a new campaign, whether or not the first was sent', () => {
  for (const sent of [true, false]) {
    const app = open()
    const first = blackFriday(app)
    app.session.complete()
    if (sent) send(app, first)
    app.daVinci.requestCampaign(ACCOUNT, 'Run a campaign to win back lapsed customers')
    const second = draftOf(app.daVinci.createDraft())
    assert.notEqual(second.draftId, first)
    const campaign = app.campaigns.getCampaign(second.draftId!)!
    assert.deepEqual([campaign.status, campaign.listName, campaign.name], ['Draft', second.audience, second.name])
    assert.doesNotMatch(campaign.name, /Black Friday/)
  }
})

test('a campaign that has gone out is never called an editable draft', () => {
  const app = open()
  const first = blackFriday(app)
  assert.equal(draftOf(app.daVinci.createDraft()).draftId, first)
  send(app, first)
  // Coming back to the conversation starts over; the buttons of an older card make a new draft.
  assert.equal(app.daVinci.resume()!.cards, undefined)
  assert.equal(app.session.activeSession!.stage, 'objective')
  const again = open()
  const old = blackFriday(again)
  send(again, old)
  assert.notEqual(draftOf(again.daVinci.createDraft()).draftId, old)
})

test('opening the campaign of an older card says where that campaign stands', () => {
  const app = open()
  const id = blackFriday(app)
  assert.match(app.daVinci.openedText(id), /Your draft is open.*Nothing has been sent/)
  app.campaigns.updateCampaignDraft(id, { ...app.campaigns.getCampaign(id)!.config!, scheduleMethod: 'tzo', scheduleDate: '2099-01-04', scheduleTime: '09:00' }, true)
  assert.match(app.daVinci.openedText(id), /^This campaign is scheduled/)
  send(app, id)
  assert.match(app.daVinci.openedText(id), /already started sending/)
})

test('"my VIPs" names the audience as "my VIP customers" does', () => {
  for (const words of ['my VIPs', 'my VIP customers']) {
    const app = open()
    const answer = app.daVinci.requestCampaign(ACCOUNT, `Draft a flash sale campaign for ${words}`)
    assert.match(answer.reply, /for VIP Customer Circle/, words)
  }
})

// ── What was agreed is what is saved ─────────────────────────────────────────

type Answer = NonNullable<ReturnType<App['daVinci']['handleText']>>
const say = (app: App, text: string): Answer => {
  const answer = app.daVinci.handleText(text)
  assert.ok(answer, `${text}: the brief did not answer`)
  return answer
}
const count = (app: App) => app.campaigns.campaigns.length

test('a brief waiting at its check makes a draft on a yes, and on nothing else', () => {
  for (const text of ['No, do not draft it', 'I am not ready yet', 'Create a coupon for the sale', 'Draft a summer sale campaign for Newsletter Subscribers', 'take me to orders']) {
    const app = open()
    app.daVinci.requestCampaign(ACCOUNT, 'Draft a Black Friday campaign for my VIP customers')
    const before = count(app)
    app.daVinci.handleText(text)
    assert.equal(count(app), before, text)
  }
  const app = open()
  app.daVinci.requestCampaign(ACCOUNT, 'Draft a Black Friday campaign for my VIP customers')
  const next = say(app, 'Draft a summer sale campaign for Newsletter Subscribers')
  assert.match(next.reply, /a Summer Sale campaign to promote an offer, for Newsletter Subscribers/)
  assert.equal(draftOf(say(app, 'yes, create it')).audience, 'Newsletter Subscribers')
})

test('the audience can be changed at the check, to any list or segment of the account', () => {
  const app = open()
  app.daVinci.requestCampaign(ACCOUNT, 'Draft a flash sale campaign for my VIP customers')
  assert.match(say(app, 'send it to newsletter subscribers instead').reply, /^It now goes to Newsletter Subscribers\./)
  assert.match(say(app, 'Use Repeat Buyers').reply, /^It now goes to Repeat Buyers\./)
  assert.match(say(app, 'change the audience').reply, /Who should receive it instead/)
  assert.equal(draftOf((say(app, 'the Black Friday 2025 list'), app.daVinci.createDraft())).audience, 'Black Friday 2025')
})

test('"fall", "Halloween" and "small" do not pick the whole subscriber list', () => {
  for (const text of ['Create a fall sale campaign', 'Draft a Halloween campaign', 'Run a small thank-you campaign']) {
    const app = open()
    const answer = app.daVinci.requestCampaign(ACCOUNT, text)
    assert.doesNotMatch(answer.reply, /Master Subscriber List/, text)
    assert.equal(app.session.activeSession!.brief.audience, null, text)
  }
})

test('a changed brief changes the draft that is there, and leaves what the merchant wrote', () => {
  const app = open()
  app.daVinci.requestCampaign(ACCOUNT, 'Draft a Black Friday campaign for my VIP customers')
  const first = draftOf(app.daVinci.createDraft())
  const id = first.draftId!
  app.session.complete() // opened in the builder
  app.campaigns.updateCampaignDraft(id, { ...app.campaigns.getCampaign(id)!.config!, subject: 'My own subject' })
  app.daVinci.changeBrief({ accountId: ACCOUNT, brief: first.brief, draftId: id })
  say(app, 'Announce our new store in Austin')
  say(app, 'Newsletter Subscribers')
  const before = count(app)
  const answer = say(app, 'yes')
  assert.match(answer.reply, /^I changed your draft to the new brief/)
  assert.equal(count(app), before)
  const campaign = app.campaigns.getCampaign(id)!
  assert.deepEqual([campaign.listName, campaign.config!.audienceListIds.length, campaign.config!.subject], ['Newsletter Subscribers', 1, 'My own subject'])
  assert.doesNotMatch(campaign.name, /Black Friday/)
})

test('a card acts on the campaign it shows, whatever came after it, and after a refresh', () => {
  const app = open()
  const card = app.daVinci.requestCampaign(ACCOUNT, 'Draft a flash sale campaign for my VIP customers').onboardingCard!
  app.daVinci.requestCampaign(ACCOUNT, 'Draft a Black Friday campaign for everyone')
  const pressed = { accountId: ACCOUNT, brief: card.brief, draftId: card.draftId }
  assert.equal(draftOf(app.daVinci.createDraft(pressed)).audience, 'VIP Customer Circle')
  app.session.reset(ACCOUNT) // New chat
  assert.equal(draftOf(app.daVinci.createDraft(pressed)).audience, 'VIP Customer Circle')
  app.session.reset(ACCOUNT)
  assert.match(app.daVinci.changeBrief(pressed).reply, /What should this campaign achieve instead/)
})

test('a brief is picked up again after a refresh', () => {
  const app = open()
  app.daVinci.requestCampaign(ACCOUNT, 'Draft a clearance campaign for my VIP customers')
  say(app, 'never mind')
  const saved = new Map(memory)
  setActivePinia(createPinia())
  saved.forEach((value, key) => memory.set(key, value))
  const later = { campaigns: useCampaignsStore(), session: useDaVinciOnboardingStore(), daVinci: useDaVinciCampaignOnboarding() }
  assert.match(later.daVinci.pickUp(ACCOUNT).reply, /ready|to review/)
  assert.equal(draftOf(later.daVinci.createDraft()).audience, 'VIP Customer Circle')
})

test('the subject line, discount and send time of a request are used or named', () => {
  const app = open()
  app.daVinci.requestCampaign(ACCOUNT, 'Draft an email campaign offering 20% off helmets to Newsletter Subscribers, subject "Helmets for less", send on January 5 at 9am')
  const made = app.daVinci.createDraft()
  assert.equal(draftOf(made).subject, 'Helmets for less')
  assert.match(made.reply, /The send time is still yours to set: you asked for January 5 at 9am\./)
  const plain = open()
  plain.daVinci.requestCampaign(ACCOUNT, 'Draft a 20% off campaign for Newsletter Subscribers')
  assert.equal(draftOf(plain.daVinci.createDraft()).subject, '20% off, picked for you')
})

test('a checkpoint the browser kept only in part is started afresh', () => {
  for (const kept of ['{"accountId":"2000290","stage":"audience"}', '{"accountId":"2000290","stage":"dancing","brief":{"objective":"","audience":null},"readiness":[]}', '[]', '"x"', '{']) {
    const app = open()
    memory.set(`mp.davinci.campaign-onboarding.v1:${ACCOUNT}`, kept)
    assert.equal(app.session.peek(ACCOUNT), null, kept)
    assert.match(app.daVinci.requestCampaign(ACCOUNT, 'Run a campaign').reply, /what should this campaign achieve/i, kept)
  }
})
