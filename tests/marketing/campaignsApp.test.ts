// Campaigns and journeys as the app's own stores keep them: across a refresh, two accounts and two tabs.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
let full = false
const window = new EventTarget()
setMaxListeners(0, window)
Object.assign(globalThis, {
  window,
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (full) throw new Error('QuotaExceededError')
      memory.set(key, String(value))
    },
    removeItem: (key: string) => { memory.delete(key) },
  },
})

const { createPinia, setActivePinia } = await import('pinia')
const { nextTick } = await import('vue')
const { useCampaignsStore } = await import('@/stores/useCampaigns')
const { useDataJourneysStore } = await import('@/stores/useDataJourneys')
const { useSmsStore } = await import('@/stores/useSms')
const { useContentStore } = await import('@/stores/useContent')
const { catalogByKind, fieldError } = await import('@/stores/journeyFlowData')
const { useFoldersStore } = await import('@/stores/useFolders')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { useToast } = await import('@/composables/useToast')
const { templateById } = await import('@/stores/journeyFlowData')
const { emailCampaignGaps } = await import('@/marketing/campaignRules')
const { MAX_EMAIL_PRODUCTS, newBlock, startingBlocks } = await import('@/marketing/emailBlocks')
const { sampleEmailBlocks } = await import('@/marketing/sampleEmails')

type Input = Parameters<ReturnType<typeof useCampaignsStore>['createCampaign']>[0]
const input = (over: Partial<Input> = {}): Input => ({
  kind: 'email', name: 'Winter sale', subject: '20% off', preheader: '', tag: '', audienceSummary: 'VIP Members',
  audienceListIds: [], audienceSegmentIds: [5], audienceTableIds: [], brand: 'Maropost', senderName: 'Audit Sender',
  senderEmail: 'hello@example.com', replyTo: 'support@example.com', language: 'English (US)', address: '100 King St',
  suppressListIds: [], suppressJourneyIds: [], suppressSegmentIds: [], suppressSecureListIds: [], contentId: 4,
  showPreviewLink: false, dynamicPreview: false, spamCheckResult: null, scheduleType: 'scheduled', scheduleMethod: 'tzo',
  scheduleDate: '2099-01-04', scheduleTime: '09:00', timezone: 'America/New_York',
  optimizations: { sto: false, tzo: true, cto: false, preSend: false }, ...over,
})
/** The app after a refresh: new stores over the same storage. */
const open = () => {
  setActivePinia(createPinia())
  return { campaigns: useCampaignsStore(), data: useDataJourneysStore(), sms: useSmsStore(), content: useContentStore(), folders: useFoldersStore(), accounts: useAccountsStore() }
}

test('nothing is kept until something changes', async () => {
  memory.clear()
  const app = open()
  await nextTick()
  assert.equal(app.campaigns.campaigns.length, 42)
  assert.equal(app.campaigns.journeys.length, 8)
  assert.deepEqual([...memory.keys()].filter((k) => /campaigns|journeys|contents|folders/.test(k)), [])
})

test('campaigns, journeys and their changes are there after a refresh', async () => {
  memory.clear()
  const app = open()
  const id = app.campaigns.createCampaign(input(), true)
  app.campaigns.deleteCampaigns([12])
  app.campaigns.moveToFolder(10, 'cmp-promotions')
  app.campaigns.setJourneyStatus(5, 'Paused')
  app.campaigns.saveJourneyFlow(1, app.campaigns.journeyFlows[1]!.slice(0, 6), 'Welcome, shorter')
  const sms = app.sms.createSmsCampaign({ name: 'Text', messagePreview: 'Hi', message: 'Hi', audience: 'SMS Opted-In', sentDate: null, scheduleType: 'now' }, false)
  const data = app.data.createDataJourney({ name: 'Nightly', endDate: '', endTime: '', enabled: true, allowMultiple: false })
  const scheduledFor = app.campaigns.getCampaign(10)!.sentDate
  await nextTick()

  const again = open()
  assert.equal(again.campaigns.campaigns.length, 42)
  assert.equal(again.campaigns.getCampaign(id)!.status, 'Scheduled')
  assert.equal(again.campaigns.getCampaign(id)!.config!.senderName, 'Audit Sender')
  assert.equal(again.campaigns.getCampaign(12), undefined)
  assert.equal(again.campaigns.getCampaign(10)!.folderId, 'cmp-promotions')
  assert.equal(again.campaigns.getCampaign(10)!.sentDate, scheduledFor)
  assert.equal(again.campaigns.journeys.find((j) => j.id === 5)!.status, 'Paused')
  assert.equal(again.campaigns.journeys.find((j) => j.id === 1)!.name, 'Welcome, shorter')
  assert.equal(again.campaigns.journeyFlows[1]!.length, 6)
  assert.equal(again.sms.getSmsCampaign(sms)!.name, 'Text')
  assert.equal(again.data.dataJourneys.find((j) => j.id === data)!.status, 'Draft')
  assert.equal(again.data.getFlow(data)!.length, 1)
})

test('each account keeps its own, and no two accounts give out the same number', async () => {
  memory.clear()
  const app = open()
  const [first, second] = app.accounts.accounts.map((a) => a.id) as [string, string]
  const mine = app.campaigns.createCampaign(input())
  app.accounts.switchTo(second)
  assert.equal(app.campaigns.getCampaign(mine), undefined)
  assert.notEqual(app.campaigns.createCampaign(input({ name: 'Other account' })), mine)
  app.accounts.switchTo(first)
  assert.equal(app.campaigns.getCampaign(mine)!.name, 'Winter sale')
  assert.equal(app.campaigns.campaigns.length, 43)
})

test('a change in another tab is taken over', async () => {
  memory.clear()
  const tab = open()
  const other = open()
  other.campaigns.setJourneyStatus(5, 'Paused')
  await nextTick()
  window.dispatchEvent(Object.assign(new Event('storage'), { key: `mp.journeys.v1:${tab.accounts.activeId}` }))
  assert.equal(tab.campaigns.journeys.find((j) => j.id === 5)!.status, 'Paused')
})

test('full storage: the change stays on the page and the person is told once', async () => {
  memory.clear()
  const app = open()
  const { toasts } = useToast()
  const before = toasts.value.length
  full = true
  app.campaigns.moveToFolder(1, null)
  await nextTick()
  app.campaigns.moveToFolder(2, null)
  await nextTick()
  full = false
  assert.equal(app.campaigns.getCampaign(1)!.folderId, null)
  assert.equal(toasts.value.length - before, 1)
})

test('a journey is only Active when its flow is complete', () => {
  memory.clear()
  const { campaigns, data } = open()
  const settings = { enabled: true, retrigger: false }
  const scratch = campaigns.createJourney({ name: 'New', templateId: 'scratch', settings })
  const status = () => campaigns.journeys.find((j) => j.id === scratch)!.status
  assert.equal(status(), 'Draft')
  assert.match(campaigns.setJourneyStatus(scratch, 'Active')!, /action step/)
  assert.equal(status(), 'Draft')
  campaigns.saveJourneyFlow(scratch, templateById.welcome!.nodes, 'New')
  assert.equal(campaigns.setJourneyStatus(scratch, 'Active'), null)
  assert.equal(status(), 'Active')
  const ready = campaigns.createJourney({ name: 'Ready', templateId: 'welcome', settings })
  assert.equal(campaigns.journeys.find((j) => j.id === ready)!.status, 'Active')
  // Every sample that is paused can be switched on again.
  for (const j of campaigns.journeys.filter((x) => x.status === 'Paused')) assert.equal(campaigns.setJourneyStatus(j.id, 'Active'), null)

  const nightly = data.createDataJourney({ name: 'Nightly', endDate: '', endTime: '', enabled: true, allowMultiple: false })
  assert.ok(data.toggleDataJourney(nightly))
  assert.equal(data.dataJourneys.find((j) => j.id === nightly)!.status, 'Draft')
})

test('a copied journey has nobody in it', () => {
  memory.clear()
  const { campaigns } = open()
  const copy = campaigns.duplicateJourney(1)!
  assert.ok(campaigns.journeyFlows[copy]!.every((n) => n.contacts === undefined))
})

test('a scheduled campaign can be paused, and changing it takes it off its date', () => {
  memory.clear()
  const { campaigns } = open()
  const id = campaigns.createCampaign(input(), true)
  campaigns.pauseCampaign(id)
  assert.equal(campaigns.getCampaign(id)!.status, 'Draft')
  assert.equal(campaigns.getCampaign(id)!.sentDate, null)
  assert.equal(campaigns.getCampaign(id)!.config!.scheduleDate, '2099-01-04')
  campaigns.updateCampaignDraft(id, input(), true)
  assert.equal(campaigns.getCampaign(id)!.status, 'Scheduled')
  campaigns.updateCampaignDraft(id, input({ subject: '' }))
  assert.equal(campaigns.getCampaign(id)!.status, 'Draft')
  campaigns.pauseCampaign(1)
  assert.equal(campaigns.getCampaign(1)!.status, 'Sent')
})

test('a paused campaign can go back to the date it had, and never goes out by it', () => {
  memory.clear()
  const { campaigns, sms } = open()
  const id = campaigns.createCampaign(input(), true)
  const { status, sentDate } = campaigns.getCampaign(id)!
  campaigns.pauseCampaign(id)
  assert.equal(campaigns.resumeCampaign(id, { status, sentDate }), true)
  assert.deepEqual([campaigns.getCampaign(id)!.status, campaigns.getCampaign(id)!.sentDate], [status, sentDate])
  assert.equal(campaigns.resumeCampaign(id, { status, sentDate }), false, 'it was not paused')
  // Its time came while it was paused.
  campaigns.pauseCampaign(id)
  campaigns.getCampaign(id)!.config!.scheduleDate = '2020-01-04'
  assert.equal(campaigns.resumeCampaign(id, { status, sentDate }), false)
  assert.equal(campaigns.getCampaign(id)!.status, 'Draft')
  const text = sms.smsCampaigns.find((c) => c.status === 'Scheduled')!
  const was = { status: text.status, sentDate: text.sentDate }
  sms.pauseSmsCampaign(text.id)
  assert.equal(text.status, 'Draft')
  assert.equal(sms.resumeSmsCampaign(text.id, { ...was, sentDate: '2020-01-04' }), false)
  assert.equal(sms.resumeSmsCampaign(text.id, was), true)
  assert.deepEqual({ status: text.status, sentDate: text.sentDate }, was)
})

test('a copied campaign opens under its own name', () => {
  memory.clear()
  const { campaigns } = open()
  const id = campaigns.createCampaign(input())
  campaigns.duplicateCampaign(id)
  const copy = campaigns.campaigns.find((c) => c.name === 'Winter sale (Copy)')!
  assert.equal(copy.config!.name, 'Winter sale (Copy)')
  assert.equal(emailCampaignGaps(copy.config!, { contacts: 1, upTo: false, sources: 1 }, new Date()).length, 0)
})

test('a campaign sent here is Sent a few minutes later, with no figures, and stays so after a refresh', async () => {
  memory.clear()
  const app = open()
  const id = app.campaigns.createCampaign(input({ scheduleType: 'now', scheduleMethod: 'send_now', scheduleDate: null, scheduleTime: null }), true)
  const text = app.sms.createSmsCampaign({ name: 'Text', messagePreview: 'Hi', message: 'Hi', audience: 'SMS Opted-In', sentDate: null, scheduleType: 'now' }, true)
  app.campaigns.catchUp()
  assert.equal(app.campaigns.getCampaign(id)!.status, 'Sending')
  const later = new Date(Date.now() + 5 * 60_000)
  app.campaigns.catchUp(later)
  app.sms.catchUp(later)
  assert.equal(app.campaigns.getCampaign(id)!.status, 'Sent')
  assert.equal(app.campaigns.getCampaign(id)!.metrics.sent, 0)
  assert.equal(app.sms.getSmsCampaign(text)!.status, 'Sent')
  // The samples that are sending stay as written.
  assert.equal(app.campaigns.getCampaign(13)!.status, 'Sending')
  await nextTick()
  assert.equal(open().campaigns.getCampaign(id)!.status, 'Sent')
})

test('a scheduled campaign whose date has passed is Sent when the app is opened again', async () => {
  memory.clear()
  const app = open()
  const id = app.campaigns.createCampaign(input({ scheduleDate: '2026-01-04' }), true)
  assert.equal(app.campaigns.getCampaign(id)!.status, 'Scheduled')
  await nextTick()
  const again = open().campaigns.getCampaign(id)!
  assert.deepEqual([again.status, again.sentDate], ['Sent', '2026-01-04'])
})

const text = { name: 'Text', messagePreview: 'Hi', message: 'Hi', audience: 'SMS Opted-In', sentDate: null, scheduleType: 'scheduled' as const, scheduleDate: '2099-01-04', scheduleTime: '09:00' }

test('a scheduled text campaign saved without scheduling it again is a draft, and does not go out', () => {
  memory.clear()
  const { sms } = open()
  const id = sms.createSmsCampaign(text, true)
  assert.equal(sms.updateSmsCampaign(id, { ...text, scheduleDate: '2026-01-04' }), true)
  sms.catchUp()
  assert.equal(sms.getSmsCampaign(id)!.status, 'Draft')
  // The sample that is scheduled, too.
  assert.equal(sms.updateSmsCampaign(3, text), true)
  assert.equal(sms.getSmsCampaign(3)!.status, 'Draft')
  assert.equal(sms.updateSmsCampaign(id, text, true), true)
  assert.equal(sms.getSmsCampaign(id)!.status, 'Scheduled')
})

test('a campaign whose time has come can’t be changed or sent again', () => {
  memory.clear()
  const { campaigns, sms } = open()
  // Nothing has looked at the clock since the time passed.
  const id = campaigns.createCampaign(input({ scheduleDate: '2026-01-04' }), true)
  assert.equal(campaigns.updateCampaignDraft(id, input({ subject: 'Another offer' })), false)
  assert.equal(campaigns.updateCampaignDraft(id, input({ subject: 'Another offer' }), true), false)
  const sent = campaigns.getCampaign(id)!
  assert.deepEqual([sent.status, sent.config!.subject, sent.config!.scheduleDate], ['Sent', '20% off', '2026-01-04'])

  const message = sms.createSmsCampaign({ ...text, scheduleDate: '2026-01-04' }, true)
  assert.equal(sms.updateSmsCampaign(message, { ...text, message: 'Another' }, true), false)
  assert.deepEqual([sms.getSmsCampaign(message)!.status, sms.getSmsCampaign(message)!.message], ['Sent', 'Hi'])
})

test('an A/B campaign waits for its groups; one sent now does not', () => {
  memory.clear()
  const { campaigns } = open()
  const group = (id: number, date: string, time: string) =>
    ({ id, name: `Group ${id}`, contentId: 200, subject: 'Hi', preheader: '', fromName: 'Store', sizePercent: 20, date, time })
  const ab = input({ kind: 'ab_email', scheduleDate: '2099-01-04', scheduleTime: '09:00', splitGroups: [group(1, '2099-01-06', '09:00'), group(2, '2099-01-04', '23:30')] })
  const id = campaigns.createCampaign(ab, true)
  const now = campaigns.createCampaign({ ...ab, scheduleType: 'now', scheduleMethod: 'send_now' }, true)
  const at = (when: string) => {
    campaigns.catchUp(new Date(when))
    return [campaigns.getCampaign(id)!.status, campaigns.getCampaign(now)!.status]
  }
  assert.deepEqual(at('2099-01-04T12:00'), ['Scheduled', 'Sent'])
  assert.deepEqual(at('2099-01-05T12:00'), ['Sending', 'Sent'])
  assert.deepEqual(at('2099-01-06T09:05'), ['Sent', 'Sent'])
})

test('contents and folders are there after a refresh, each account with its own', async () => {
  memory.clear()
  const app = open()
  const [first, second] = app.accounts.accounts.map((a) => a.id) as [string, string]
  const folder = app.folders.createFolder('campaigns', 'Holiday')
  app.folders.renameFolder('cmp-promotions', 'Offers')
  app.folders.deleteFolder('cmp-newsletter')
  const content = app.content.createContent('Winter email', 'WYSIWYG', null)
  app.content.removeContent([200])
  app.campaigns.moveToFolder(30, folder.id)
  await nextTick()

  const again = open()
  assert.equal(again.folders.getFolder(again.campaigns.getCampaign(30)!.folderId)!.name, 'Holiday')
  assert.equal(again.folders.getFolder('cmp-promotions')!.name, 'Offers')
  assert.equal(again.folders.getFolder('cmp-newsletter'), undefined)
  // New folders stay at the end of the list, where they were made.
  assert.deepEqual(again.folders.foldersByScope('campaigns').map((f) => f.name), app.folders.foldersByScope('campaigns').map((f) => f.name))
  assert.equal(again.content.getItem(content.id)!.name, 'Winter email')
  assert.equal(again.content.getItem(200), undefined)
  assert.equal(again.content.items.length, app.content.items.length)

  again.accounts.switchTo(second)
  assert.equal(again.folders.getFolder(folder.id), undefined)
  assert.equal(again.folders.getFolder('cmp-newsletter')!.name, 'Newsletter')
  assert.equal(again.content.getItem(content.id), undefined)
  assert.notEqual(again.folders.createFolder('campaigns', 'Other').id, folder.id)
  assert.notEqual(again.content.createContent('Other', 'WYSIWYG').id, content.id)
  again.accounts.switchTo(first)
  assert.equal(again.folders.getFolder(folder.id)!.name, 'Holiday')
})

test('the number of something deleted is never given out again', async () => {
  memory.clear()
  const app = open()
  // Numbers a campaign saved before folders and contents were kept may still hold.
  const folder = app.folders.createFolder('campaigns', 'Holiday').id
  const content = app.content.createContent('Winter email', 'WYSIWYG').id
  assert.ok(Number(folder.split('-').at(-1)) >= 1000 && content >= 10_000)
  const campaign = app.campaigns.createCampaign(input())
  await nextTick()
  app.folders.deleteFolder(folder)
  app.content.removeContent([content])
  app.campaigns.deleteCampaigns([campaign])
  await nextTick()
  const none = (a: ReturnType<typeof open>) => {
    assert.notEqual(a.folders.createFolder('campaigns', 'Loyalty').id, folder)
    assert.notEqual(a.content.createContent('Spring email', 'WYSIWYG').id, content)
    assert.notEqual(a.campaigns.createCampaign(input()), campaign)
  }
  none(open())
  none(app)
})

test('what is written in an email content is there after a refresh, and in its copy', async () => {
  memory.clear()
  const app = open()
  const content = app.content.createContent('Winter email', 'Drag & Drop')
  const written = [{ ...newBlock('title', []), text: 'Snow is here' }, { ...newBlock('list', []), id: 'b2', items: ['Gloves', 'Lights'] }]
  app.content.saveBlocks(content.id, written)
  written[0]!.text = 'Typed after saving'
  app.content.saveBlocks(9001, [{ ...newBlock('title', []), text: 'Our winter sale' }])
  const copy = app.content.cloneContent(content.id)!
  app.content.saveBlocks(copy.id, [])
  await nextTick()

  const again = open()
  const texts = (id: number) => again.content.getItem(id)!.blocks.map((b) => b.text || b.items.join('+'))
  assert.deepEqual(texts(content.id), ['Snow is here', 'Gloves+Lights'])
  assert.deepEqual([texts(9001), texts(copy.id)], [['Our winter sale'], []])
  assert.ok(again.content.getItem(9001)!.updatedAt >= app.content.getItem(9001)!.createdAt)
  // One that was never written in says its own words, not another's text.
  const untouched = again.content.getItem(200)!
  assert.deepEqual(untouched.blocks, sampleEmailBlocks(untouched))
})

test('an email content kept before its text was, or with text that cannot be read, still opens', () => {
  const row = { id: 10_004, name: 'Kept earlier', editorType: 'WYSIWYG', createdAt: '2026-12-23T09:00:00.000Z', updatedAt: '2026-12-23T09:00:00.000Z', folderId: null, archived: false, usedByCampaigns: 0 }
  memory.clear()
  memory.set('mp.contents.v1:2000290', JSON.stringify({ rows: [row, { ...row, id: 10_005, blocks: [{ id: 'b1', type: 'title' }] }], removed: [] }))
  const app = open()
  for (const id of [10_004, 10_005]) assert.ok(app.content.getItem(id)!.blocks.length > 0, String(id))
  // A sample goes back to its own text.
  memory.set('mp.contents.v1:2000290', JSON.stringify({ rows: [{ id: 9001, blocks: null }], removed: [] }))
  const sample = open().content.getItem(9001)!
  assert.deepEqual(sample.blocks, sampleEmailBlocks(sample))
})

test('the demo stores’ email contents keep their dates when the page is opened again', (t) => {
  memory.clear()
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 24, 9, 5) })
  const dates = () => open().content.items.filter((i) => i.id >= 9001 && i.id < 10_000).map((i) => [i.name, i.createdAt, i.updatedAt])
  const before = dates()
  assert.equal(before.length, 7)
  t.mock.timers.setTime(new Date(2026, 11, 24, 23, 40).getTime())
  assert.deepEqual(dates(), before)
  assert.ok(before.every(([, created, updated]) => created! < updated! && Date.parse(updated!) < new Date(2026, 11, 24).getTime()))
})

test('an email started from nothing says what goes where, in no one’s name', () => {
  const said = startingBlocks().map((b) => b.text || b.label)
  assert.deepEqual(said, ['Your headline here', 'Write a short, friendly paragraph to introduce this email.', 'Shop now'])
  assert.deepEqual(startingBlocks({ headline: 'Snow is here', button: 'See the range' }).map((b) => b.text || b.label), ['Snow is here', said[1], 'See the range'])
})

test('every sample email has a real headline, and a product row never holds more than fits', () => {
  memory.clear()
  const { content } = open()
  for (const item of content.items.filter((i) => i.id < 10_000)) {
    assert.notEqual(item.blocks.find((b) => b.type === 'title')!.text, item.name)
    for (const block of item.blocks) if (block.type === 'products') assert.ok(block.items.length > 0 && block.items.length <= MAX_EMAIL_PRODUCTS, item.name)
  }
  // Hallonvik shows its prices to approved trade buyers only.
  assert.ok(!content.getItem(9007)!.blocks.some((b) => b.type === 'products'))
})

test('a new block has an id no other block has', () => {
  const blocks = startingBlocks()
  const block = newBlock('image', blocks)
  assert.equal(new Set([...blocks, block].map((b) => b.id)).size, blocks.length + 1)
})

test('a scheduled campaign whose content is deleted goes back to a draft', async () => {
  memory.clear()
  const app = open()
  const content = app.content.createContent('Winter email', 'WYSIWYG').id
  const other = app.content.createContent('Other email', 'WYSIWYG').id
  const group = (id: number, contentId: number) =>
    ({ id, name: `Group ${id}`, contentId, subject: 'Hi', preheader: '', fromName: 'Store', sizePercent: 20, date: '2099-01-04', time: '09:00' })
  const using = [
    app.campaigns.createCampaign(input({ contentId: content }), true),
    app.campaigns.createCampaign(input({ contentId: content, scheduleMethod: 'recurring' }), true),
    app.campaigns.createCampaign(input({ kind: 'ab_email', contentId: other, splitGroups: [group(1, other), group(2, content)] }), true),
  ]
  const elsewhere = app.campaigns.createCampaign(input({ contentId: other }), true)
  // Its time has come, though nothing has looked at the clock since: it went out with its content.
  const gone = app.campaigns.createCampaign(input({ contentId: content, scheduleDate: '2026-01-04' }), true)
  app.content.removeContent([content])
  await nextTick()
  const again = open()
  again.campaigns.catchUp(new Date('2099-02-01T12:00'))
  assert.deepEqual(using.map((id) => again.campaigns.getCampaign(id)!.status), ['Draft', 'Draft', 'Draft'])
  assert.deepEqual([elsewhere, gone].map((id) => again.campaigns.getCampaign(id)!.status), ['Sent', 'Sent'])
})

test('archived content is not offered to a campaign, unless the campaign already sends it', () => {
  memory.clear()
  const { content } = open()
  const kept = content.createContent('Winter email', 'WYSIWYG').id
  const archived = content.createContent('Autumn email', 'WYSIWYG').id
  content.setArchived([archived], true)
  const offered = (chosen: (number | null)[]) => content.choices(chosen).map((c) => c.value)
  assert.ok(offered([null]).includes(kept) && !offered([null]).includes(archived))
  assert.ok(offered([archived]).includes(archived))
})

test('a content counts every campaign that sends it, split groups included', () => {
  memory.clear()
  const { campaigns, content } = open()
  const item = content.createContent('Winter email', 'WYSIWYG')
  assert.equal(content.usedBy(item), 0)
  campaigns.createCampaign(input({ contentId: item.id }), true)
  campaigns.createCampaign(input({ contentId: item.id, scheduleMethod: 'send_now' }), true)
  const group = { id: 1, name: 'A', subject: 'S', preheader: '', fromName: 'M', sizePercent: 10, date: '', time: '' }
  campaigns.createCampaign(input({ contentId: null, splitGroups: [{ ...group, contentId: 200 }, { ...group, id: 2, contentId: item.id }] }))
  assert.equal(content.usedBy(item), 3)
  // The sample's own campaigns still count.
  const sample = content.items.find((i) => i.usedByCampaigns > 0)!
  assert.equal(content.usedBy(sample), sample.usedByCampaigns)
})

test('a renamed content keeps its new name after a refresh, and journeys that send it follow', async () => {
  memory.clear()
  const app = open()
  const item = app.content.createContent('Untitled content', 'Drag & Drop')
  const flow = structuredClone(JSON.parse(JSON.stringify(app.campaigns.journeyFlows[1]!)) as typeof app.campaigns.journeyFlows[1])!
  const step = flow.find((n) => n.kind === 'send-email')!
  step.config.content = 'Untitled content'
  app.campaigns.saveJourneyFlow(1, flow, 'Welcome')
  app.content.rename(item.id, '  ')
  assert.equal(app.content.getItem(item.id)!.name, 'Untitled content')
  app.content.rename(item.id, ' Winter email ')
  await nextTick()

  const again = open()
  assert.equal(again.content.getItem(item.id)!.name, 'Winter email')
  assert.equal(again.campaigns.journeyFlows[1]!.find((n) => n.id === step.id)!.config.content, 'Winter email')

  // Two contents with one name: the journey may mean the other one, which still has it.
  const first = again.content.createContent('Twin', 'WYSIWYG')
  again.content.createContent('Twin', 'WYSIWYG')
  again.campaigns.journeyFlows[1]!.find((n) => n.id === step.id)!.config.content = 'Twin'
  again.content.rename(first.id, 'Not the twin')
  assert.equal(again.campaigns.journeyFlows[1]!.find((n) => n.id === step.id)!.config.content, 'Twin')
})

test('the list names the trigger a journey has now', () => {
  memory.clear()
  const { campaigns } = open()
  const settings = { enabled: false, retrigger: false }
  const id = campaigns.createJourney({ name: 'New', templateId: 'scratch', settings })
  const triggerOf = (journey: number) => campaigns.journeys.find((j) => j.id === journey)!.trigger
  const saveWith = (journey: number, change = {}) => {
    const [first, ...rest] = campaigns.journeyFlows[journey]!
    campaigns.saveJourneyFlow(journey, [{ ...first!, ...change }, ...rest], 'New')
  }
  saveWith(id)
  assert.equal(triggerOf(id), 'Choose a trigger')
  saveWith(id, { title: 'New Subscription' })
  assert.equal(triggerOf(id), 'New Subscription')
  // One made before this was right is put right by its next save.
  campaigns.journeys.find((j) => j.id === id)!.trigger = 'Choose a trigger'
  saveWith(id)
  assert.equal(triggerOf(id), 'New Subscription')
  // A sample's own short name stays until its trigger changes.
  saveWith(1)
  assert.equal(triggerOf(1), 'List Join')
  // Naming the step is not choosing another trigger.
  saveWith(1, { title: 'My entry door' })
  assert.equal(triggerOf(1), 'List Join')
  saveWith(id, { title: 'My entry door', configured: true })
  assert.equal(triggerOf(id), 'New Subscription')
  // The step keeps the merchant's name while its trigger changes.
  saveWith(1, { kind: 'product-purchased' })
  assert.equal(triggerOf(1), 'Product Purchased')
  // Sample 7 has no trigger yet. Its first one is New Subscription, the kind its empty step already has.
  saveWith(7)
  assert.equal(triggerOf(7), 'Referral Link Click')
  saveWith(7, { title: 'New Subscription' })
  assert.equal(triggerOf(7), 'New Subscription')
})

test('a journey step refuses an address that is not one', () => {
  const field = (key: string) => catalogByKind['send-email']!.fields.find((f) => f.key === key)!
  assert.match(fieldError(field('fromEmail'), 'not-an-email'), /email address/)
  assert.match(fieldError(field('replyTo'), 'nobody'), /email address/)
  assert.equal(fieldError(field('replyTo'), 'help@example.com'), '')
  assert.equal(fieldError(field('fromEmail'), ' '), 'From Email is required')
  assert.equal(fieldError(field('preheader'), ''), '')
  // Not required on a data journey, but an address when it is filled in.
  const reply = catalogByKind['dj-send-campaign']!.fields.find((f) => f.key === 'replyTo')!
  assert.equal(fieldError(reply, ''), '')
  assert.match(fieldError(reply, 'nobody'), /email address/)
})
