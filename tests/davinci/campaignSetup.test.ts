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
