// The marketing work of an account someone signed up for: none of the demo company's, only what is made
// in it, and the demo company's as it was.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)
register('../support/bareRouter.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() { return memory.size },
  clear: () => memory.clear(),
}
const window = Object.assign(new EventTarget(), { localStorage, sessionStorage: localStorage })
setMaxListeners(0, window)
Object.assign(globalThis, { localStorage, sessionStorage: localStorage, window })

const { createApp, nextTick } = await import('vue')
const { createPinia } = await import('pinia')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { usePlgStore } = await import('@/stores/usePlg')
const { STORE_CAMPAIGN_TAG, useCampaignsStore } = await import('@/stores/useCampaigns')
const { useContentStore } = await import('@/stores/useContent')
const { useDataJourneysStore } = await import('@/stores/useDataJourneys')
const { useFoldersStore } = await import('@/stores/useFolders')
const { useCdpEntitiesStore } = await import('@/stores/useCdpEntities')
const { dataNodeCatalog, nodeCatalog, legacyNodeCatalog } = await import('@/stores/journeyFlowData')
const { useDaVinciCampaignOnboarding } = await import('@/composables/useDaVinciCampaignOnboarding')
const { useDaVinciOnboardingStore } = await import('@/stores/useDaVinciOnboarding')
const { useSmsStore } = await import('@/stores/useSms')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { senderOf } = await import('@/marketing/sender')
const { smsText } = await import('@/marketing/smsLength')
const { smsCampaignGaps } = await import('@/marketing/campaignRules')
const { VITAHEAL_CHANNEL_ID } = await import('@/storefront/vitahealDemo')

const DEMO = '2000290'
/** The app as a page load leaves it: what the browser kept is still there. */
const load = () => {
  createApp({}).use(createPinia())
  return { accounts: useAccountsStore(), campaigns: useCampaignsStore(), content: useContentStore(), data: useDataJourneysStore(), folders: useFoldersStore(), sms: useSmsStore() }
}
type App = ReturnType<typeof load>
const signUp = (companyName: string) => usePlgStore().createTrialAccount({ firstName: '', lastName: '', email: 'sam@example.com', companyName, ownerName: null })

/** Every list of the area, by name. */
const listsOf = ({ campaigns, content, data, folders, sms }: App) => ({
  campaigns: campaigns.campaigns, journeys: campaigns.journeys, contents: content.items, templates: content.templates,
  dataJourneys: data.dataJourneys, folders: folders.folders, sms: sms.smsCampaigns, transactionalSms: sms.transactionalSms, transactionalEmails: sms.transactionalEmails,
})
const counts = (app: App) => Object.fromEntries(Object.entries(listsOf(app)).map(([name, rows]) => [name, rows.length]))
const NONE = { campaigns: 0, journeys: 0, contents: 0, templates: 0, dataJourneys: 0, folders: 0, sms: 0, transactionalSms: 0, transactionalEmails: 0 }

type Input = Parameters<App['campaigns']['createCampaign']>[0]
const input = (over: Partial<Input> = {}): Input => ({
  kind: 'email', name: 'Opening week', subject: 'We are open', preheader: '', tag: '', audienceSummary: 'First buyers',
  audienceListIds: [], audienceSegmentIds: [], audienceTableIds: [], brand: 'Birch Supply', senderName: 'Birch Supply',
  senderEmail: 'sam@example.com', replyTo: 'sam@example.com', language: 'English (US)', address: '1 Elm St',
  suppressListIds: [], suppressJourneyIds: [], suppressSegmentIds: [], suppressSecureListIds: [], contentId: null,
  showPreviewLink: false, dynamicPreview: false, spamCheckResult: null, scheduleType: 'now', scheduleDate: null, scheduleTime: null,
  timezone: 'America/New_York', optimizations: { sto: false, tzo: false, cto: false, preSend: false }, ...over,
})

test('a new account starts with none of it, keeps what it makes, and the demo company’s stays as it was', async () => {
  memory.clear()
  let app = load()
  app.accounts.switchTo(DEMO)
  const demo = JSON.stringify(listsOf(app))
  assert.ok(Object.values(counts(app)).every((count) => count > 0))

  const birch = signUp('Birch Supply')
  app.accounts.switchTo(birch)
  assert.deepEqual(counts(app), NONE)
  assert.ok(app.content.library.length > 0, 'Maropost’s own designs are there')

  const email = app.content.createContent('Hello', 'Drag & Drop')
  const campaign = app.campaigns.createCampaign(input({ contentId: email.id }))
  const journey = app.campaigns.createJourney({ name: 'Welcome', templateId: 'welcome', settings: { enabled: false, retrigger: false } })
  const data = app.data.createDataJourney({ name: 'Nightly', endDate: '', endTime: '', enabled: false, allowMultiple: false })
  const folder = app.folders.createFolder('campaigns', 'Launch')
  app.sms.createTransactionalEmail({ name: 'Receipt', subject: 'Thanks', preheader: '', fromName: 'Birch Supply', fromEmail: 'sam@example.com', replyTo: 'sam@example.com', language: 'English (US)', contentId: null, showPreviewLink: false, brand: 'Birch Supply', tag: '', address: '' })
  app.sms.createTransactionalSms({ name: 'Shipped', messagePreview: 'On its way', senderId: 'BIRCH', audience: 'All contacts' })
  // None of the demo company's numbers: a report or a run history is found by them.
  assert.ok(campaign > 106 && journey > 8 && data > 12 && email.id > 9007)
  assert.equal(app.data.instanceCount(data), 0)
  const made = { ...NONE, campaigns: 1, journeys: 1, contents: 1, dataJourneys: 1, folders: 1, transactionalSms: 1, transactionalEmails: 1 }

  // Switched at once: it is saved for the account it was made in.
  app.accounts.switchTo(DEMO)
  assert.equal(JSON.stringify(listsOf(app)), demo)
  app.accounts.switchTo(birch)
  assert.deepEqual(counts(app), made)
  await nextTick()

  app = load()
  app.accounts.switchTo(birch)
  assert.deepEqual(counts(app), made)
  assert.equal(app.campaigns.getCampaign(campaign)?.name, 'Opening week')
  assert.equal(app.content.emailsOf(app.campaigns.getCampaign(campaign)!)[0]?.name, 'Hello')
  assert.equal(app.campaigns.getFlow(journey)?.length, 7)
  assert.equal(app.folders.getFolder(folder.id)?.name, 'Launch')
  const kept = JSON.parse(memory.get(`mp.campaigns.v1:${birch}`)!) as { removed: unknown[] }
  assert.deepEqual(kept.removed, [], 'no sample is marked as deleted')
  app.accounts.switchTo(DEMO)
  assert.equal(JSON.stringify(listsOf(app)), demo)
})

test('what an account kept while it still showed the samples loads without them', () => {
  memory.clear()
  load()
  const birch = signUp('Birch Supply')
  const own = { id: 107, name: 'Mine', folderId: null, status: 'Draft', sentDate: null, listName: 'All', metrics: { sent: 0, opens: 0, clicks: 0, unsubscribes: 0, revenue: 0 } }
  // One of its own, a sample that was renamed and one that was deleted.
  memory.set(`mp.campaigns.v1:${birch}`, JSON.stringify({ rows: [own, { id: 3, name: 'Renamed sample' }], removed: [12], last: 107 }))
  const app = load()
  app.accounts.switchTo(birch)
  assert.deepEqual(app.campaigns.campaigns.map(({ name }) => name), ['Mine'])
  assert.equal(app.campaigns.createCampaign(input()), 108)
})

test('an email that announces a store’s campaign is in the list of that store’s account', async () => {
  memory.clear()
  let app = load()
  const birch = signUp('Birch Supply')
  app.accounts.switchTo(birch)
  const ownStore = useSalesChannelsStore().createChannel(birch, { name: 'Birch store', type: 'web_store', provider: 'maropost_store_builder', storeBuilderEnabled: true }).id
  const mine = app.campaigns.createCampaign(input({ name: 'Mine', tag: STORE_CAMPAIGN_TAG }))
  app.campaigns.markAnnouncement(mine, ownStore)
  // The same tag, typed by hand, announces no store's campaign.
  app.campaigns.createCampaign(input({ name: 'Tagged', tag: STORE_CAMPAIGN_TAG }))
  app.accounts.switchTo(DEMO)
  assert.equal(app.campaigns.getCampaign(mine), undefined)
  assert.equal(app.campaigns.campaigns.length, 42)
  const theirs = app.campaigns.createCampaign(input({ name: 'Vitaheal’s', tag: STORE_CAMPAIGN_TAG }))
  app.campaigns.markAnnouncement(theirs, VITAHEAL_CHANNEL_ID)
  assert.notEqual(theirs, mine)
  await nextTick()

  // The demo accounts share theirs, as before.
  app.accounts.switchTo('2000291')
  assert.equal(app.campaigns.getCampaign(theirs)?.name, 'Vitaheal’s')
  app.accounts.switchTo(birch)
  assert.deepEqual(app.campaigns.campaigns.map(({ name }) => name), ['Mine', 'Tagged'])
  // Restoring Vitaheal takes its emails, seen or not, and leaves this one.
  app.campaigns.restoreDemoHistory(VITAHEAL_CHANNEL_ID)
  await nextTick()
  app = load()
  app.accounts.switchTo(DEMO)
  assert.equal(app.campaigns.getCampaign(theirs), undefined)
  app.accounts.switchTo(birch)
  assert.deepEqual(app.campaigns.campaigns.map(({ name }) => name), ['Mine', 'Tagged'])
})

test('messages go out in the account’s own name', () => {
  memory.clear()
  const app = load()
  const birch = signUp('Birch Supply')
  assert.equal(senderOf(app.accounts.activeAccount).name, 'Maropost Store')
  app.accounts.switchTo(birch)
  assert.deepEqual(senderOf(app.accounts.activeAccount), { name: 'Birch Supply', email: 'sam@example.com', replyTo: 'sam@example.com', address: '', brands: ['Birch Supply'] })
  assert.match(smsText('Hi', 'Birch Supply'), /^Birch Supply: Hi/)
  assert.match(smsText('Hi'), /^Scooter Village: Hi/)
})

test('a text to nobody can’t go out', () => {
  const sms = { name: 'Hi', message: 'Hi', audience: 'All contacts', optOutConfirmed: true, scheduleType: 'now' as const }
  assert.deepEqual(smsCampaignGaps(sms, new Date(), 3), [])
  assert.deepEqual(smsCampaignGaps(sms, new Date(), 0).map(({ step }) => step), [2])
})

test('Da Vinci’s draft to a list without a sender goes out from the account’s owner', () => {
  memory.clear()
  const app = load()
  const birch = signUp('Birch Supply')
  app.accounts.switchTo(birch)
  useCdpEntitiesStore().addList({
    name: 'Newsletter', type: 'Normal', addToManageSubscription: false, brand: '', displayName: '', description: '', postUrl: '',
    fromName: '', fromEmail: '', replyTo: '', language: 'English', address: '1 Main St', carts: [],
  })
  const daVinci = useDaVinciCampaignOnboarding()
  daVinci.start(birch, 'text')
  daVinci.handleText('Promote an offer')
  daVinci.handleText('Use Newsletter')
  daVinci.createDraft()
  const { brand, senderName, senderEmail, replyTo, address } = app.campaigns.getCampaign(useDaVinciOnboardingStore().activeSession!.draftId!)!.config!
  assert.deepEqual([brand, senderName, senderEmail, replyTo, address], ['Birch Supply', 'Birch Supply', 'sam@example.com', 'sam@example.com', '1 Main St'])
})

test('a journey step that names a connection or audience of the demo company says what a new account has instead', () => {
  const theirs = /Salesforce|Shopify|Google Sheets|S3 Bucket|Warehouse|Lookalike|Retargeting/
  const fields = [...nodeCatalog, ...dataNodeCatalog, ...legacyNodeCatalog].flatMap((step) => step.fields).filter((field) => field.options?.some((option) => theirs.test(option)))
  assert.deepEqual(fields.map(({ key, ownFrom }) => [key, ownFrom]), [
    ['import', 'imports'], ['export', 'exports'], ['source', 'imports'], ['destination', 'exports'], ['audience', 'audiences'], ['audience', 'audiences'],
  ])
})
