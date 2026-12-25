// Settings, Service and chatbots in an account someone signed up for: its owner, what Maropost provides, and what was made there.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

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
Object.assign(globalThis, { localStorage, sessionStorage: localStorage, window: Object.assign(new EventTarget(), { localStorage, sessionStorage: localStorage }) })

const { createApp, nextTick } = await import('vue')
const { createPinia } = await import('pinia')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { usePlgStore } = await import('@/stores/usePlg')
const { useUserProfile } = await import('@/stores/useUserProfile')
const { useRbacStore } = await import('@/stores/useRbac')
const { useAccountSetupStore } = await import('@/stores/useAccountSetup')
const { useServiceSettingsStore } = await import('@/stores/useServiceSettings')
const { useTicketsStore } = await import('@/stores/useTickets')
const { useChatbotStore } = await import('@/stores/useChatbot')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { useFoldersStore } = await import('@/stores/useFolders')
const { startingSetup } = await import('@/settings/accountSetup')

const DEMO = '2000290'
/** The app as a page load leaves it: what the browser kept is still there. */
function load() {
  createApp({}).use(createPinia())
  return {
    accounts: useAccountsStore(), profile: useUserProfile(), rbac: useRbacStore(), setup: useAccountSetupStore(),
    settings: useServiceSettingsStore(), tickets: useTicketsStore(), chatbot: useChatbotStore(),
  }
}
const signUp = (ownerName: string | null = null) =>
  usePlgStore().createTrialAccount({ firstName: '', lastName: '', email: 'sam@birch.example', companyName: 'Birch Supply', ownerName })
const settle = async () => { for (let i = 0; i < 4; i++) await nextTick() }
/** What the demo company's pages are drawn from. */
const demoHas = (app: ReturnType<typeof load>) => JSON.stringify([
  app.rbac.users, app.rbac.roles, app.rbac.events, app.setup.setup, app.settings.inboxes, app.settings.supportEmails, app.settings.replyTemplates,
  app.settings.ticketTypes, app.settings.tags, app.settings.agents, app.tickets.tickets, app.tickets.customViews, app.chatbot.chatbots, app.chatbot.usage,
])
const ticket = { customer: 'Nadia', customerEmail: 'nadia@example.com', type: '', channel: '' as const, status: 'New' as const, priority: 'Low' as const, assignee: '', tags: [], subject: 'Hello', description: 'Hi' }

test('a new account has its owner, the system roles and nobody else’s settings', async () => {
  memory.clear()
  const app = load()
  const id = signUp('Sam Birch')
  app.accounts.switchTo(id)
  await settle()

  assert.deepEqual(app.rbac.users.map((user) => [user.name, user.email, user.isOwner]), [['Sam Birch', 'sam@birch.example', true]])
  assert.equal(app.rbac.currentUser?.name, 'Sam Birch')
  assert.ok(app.rbac.effectivePermissions(app.rbac.currentUserId).has('platform.account.manage'))
  assert.ok(app.rbac.roles.length > 10 && app.rbac.roles.every((role) => role.system))
  assert.deepEqual(app.rbac.events, [])
  assert.deepEqual(app.setup.setup, { apiKeys: [], webhooks: [], sending: [], tracking: [] })

  const { inboxes, supportEmails, tags, agents, replyTemplates, ticketTypes, currentAgent } = app.settings
  assert.deepEqual([inboxes, supportEmails, tags], [[], [], []])
  assert.deepEqual(agents.map((agent) => [agent.name, agent.email]), [['Sam Birch', 'sam@birch.example']])
  assert.equal(currentAgent.name, 'Sam Birch')
  assert.ok(ticketTypes.length && replyTemplates.length && replyTemplates.every((template) => template.kind === 'notification'))
  assert.deepEqual([app.tickets.tickets, app.tickets.customViews], [[], []])
  assert.deepEqual([app.chatbot.chatbots, app.chatbot.usage], [[], { used: 0, limit: 1 }])
  assert.doesNotMatch(JSON.stringify([app.rbac.users, app.setup.setup, inboxes, agents, replyTemplates]), /maropost\.com|scooter/i)
})

test('the owner is the visitor until a name is given, and it follows them into their tickets', async () => {
  memory.clear()
  const app = load()
  app.profile.setName('Ross')
  const id = signUp()
  app.accounts.switchTo(id)
  await settle()
  assert.deepEqual([app.rbac.currentUser?.name, app.settings.currentAgent.name], ['Ross', 'Ross'])
  app.tickets.createTicket({ ...ticket, inboxId: '', assignee: 'Ross' })
  app.rbac.inviteUsers({ emails: ['kim@birch.example'], roleIds: ['role-msc-agent'] })

  app.accounts.updateAccount(id, { owner: { ...app.accounts.activeAccount.owner!, name: 'Sam Birch' } })
  await settle()
  assert.deepEqual([app.rbac.currentUser?.name, app.settings.currentAgent.name, app.tickets.tickets[0]!.assignee], ['Sam Birch', 'Sam Birch', 'Sam Birch'])
  assert.deepEqual([app.rbac.users[1]!.invitedBy, app.rbac.events[0]!.actorName], ['Sam Birch', 'Sam Birch'])

  // A name given on the Agents page is the agent's own.
  app.settings.updateAgent('agent-owner', { name: 'Sammy' })
  app.accounts.updateAccount(id, { owner: { ...app.accounts.activeAccount.owner!, name: 'Samuel Birch' } })
  await settle()
  assert.equal(app.settings.currentAgent.name, 'Sammy')
  app.accounts.switchTo(DEMO)
  await settle()
  assert.equal(app.rbac.currentUser?.name, 'Ross')
})

test('what is made there is kept, and the demo company’s stay as they were', async () => {
  memory.clear()
  const app = load()
  await settle()
  const before = demoHas(app)
  const id = signUp('Sam Birch')
  app.accounts.switchTo(id)
  await settle()

  app.rbac.inviteUsers({ emails: ['kim@birch.example'], roleIds: ['role-msc-agent'] })
  const role = app.rbac.duplicateRole('role-msc-agent', 'Weekend help')!
  const key = app.setup.createKey('Warehouse', 'test')
  app.setup.addDomain('sending', 'birch.example')
  app.setup.verifyDomain('sending', 'birch.example')
  app.settings.createTag({ name: 'Urgent', color: 'red' })
  const bot = app.chatbot.create('Birch Supply', 'https://birch.example')
  await settle()
  app.accounts.switchTo(DEMO)
  await settle()
  assert.equal(demoHas(app), before)

  // The next visit, back in the account: what is made now has an id of its own.
  const later = load()
  later.accounts.switchTo(id)
  await settle()
  assert.deepEqual(later.rbac.users.map((user) => user.email), ['sam@birch.example', 'kim@birch.example'])
  assert.deepEqual(later.rbac.roles.filter((one) => !one.system).map((one) => one.id), [role.id])
  assert.equal(later.rbac.events.length, 2)
  later.rbac.inviteUsers({ emails: ['lee@birch.example'], roleIds: ['role-msc-agent'] })
  later.rbac.duplicateRole('role-msc-agent')
  for (const rows of [later.rbac.users, later.rbac.roles, later.rbac.events]) assert.equal(new Set(rows.map((row) => row.id)).size, rows.length)
  assert.deepEqual(later.setup.setup.apiKeys.map((one) => one.id), [key.id])
  assert.deepEqual(later.setup.setup.sending, [{ domain: 'birch.example', verified: true, isDefault: true }])
  assert.deepEqual(later.settings.tags.map((tag) => tag.name), ['Urgent'])
  assert.deepEqual(later.chatbot.chatbots.map((one) => one.id), [bot])
  assert.deepEqual(later.chatbot.getById(bot)?.config.knowledgeSources, [])
  assert.deepEqual(later.chatbot.usage, { used: 1, limit: 1 })
})

test('a first ticket needs no inbox, and goes into the first one made', async () => {
  memory.clear()
  const app = load()
  app.accounts.switchTo(signUp('Sam Birch'))
  await settle()
  const id = app.tickets.createTicket({ ...ticket, inboxId: '' })
  app.tickets.sendMessage(id, { mode: 'Note', to: '', body: 'Call back' })
  assert.equal(app.tickets.find(id)?.thread[1]?.author, 'Sam Birch')
  const support = app.settings.createInbox({ name: 'Support', description: '', crm: '' })
  assert.equal(app.tickets.find(id)?.inboxId, support)
  app.settings.createInbox({ name: 'Orders', description: '', crm: '' })
  await settle()
  const later = load()
  assert.deepEqual([later.tickets.tickets.length, later.tickets.find(id)?.inboxId, later.settings.inboxes.length], [1, support, 2])
})

test('a store’s chatbot is in its own account’s list only', async () => {
  memory.clear()
  const app = load()
  const demo = app.chatbot.chatbots.length
  const id = signUp('Sam Birch')
  app.accounts.switchTo(id)
  const stores = useDemoStores()
  const channel = stores.createTrialStore(id, 'Birch Supply')
  stores.apply(channel.id, 'northfold')
  await settle()
  assert.equal(app.chatbot.chatbots.length, 1)
  assert.equal(app.chatbot.usage.used, 1)
  const bot = app.chatbot.chatbots[0]!
  assert.ok(app.chatbot.getById(bot.id))
  app.accounts.switchTo(DEMO)
  await settle()
  assert.equal(app.chatbot.chatbots.length, demo)
  assert.equal(app.chatbot.getById(bot.id), undefined)
})

test('an account signed up for before this keeps what it made, without the sample rows saved with it', async () => {
  memory.clear()
  const first = load()
  const sample = JSON.parse(JSON.stringify({
    inboxes: first.settings.inboxes, supportEmails: first.settings.supportEmails, replyTemplates: first.settings.replyTemplates,
    ticketTypes: first.settings.ticketTypes, tags: first.settings.tags, agents: first.settings.agents,
  }))
  const id = signUp('Sam Birch')
  const own = { id: 'tag-100', name: 'Mine', color: 'red', createdAt: '2026-12-01T09:00:00Z', updatedAt: '2026-12-01T09:00:00Z' }
  const reply = { id: 'tpl-100', name: 'Thanks', kind: 'reply', inboxId: 'orders', attachments: [], updatedAt: '2026-12-01T09:00:00Z', body: '<p>Thanks</p>' }
  memory.set(`mp.service.v1:${id}`, JSON.stringify({
    settings: { ...sample, tags: [...sample.tags, own], replyTemplates: [...sample.replyTemplates, reply] },
    desk: { tickets: [], views: first.tickets.customViews },
  }))
  const setup = startingSetup()
  memory.set('mp.account-setup.v1', JSON.stringify({ [id]: { ...setup, webhooks: [...setup.webhooks, { id: 'hook-9', label: 'Mine', url: 'https://birch.example/hook', events: ['Order Created'] }] } }))

  const app = load()
  app.accounts.switchTo(id)
  await settle()
  assert.deepEqual(app.settings.tags.map((tag) => tag.name), ['Mine'])
  assert.deepEqual(app.settings.replyTemplates.filter((template) => template.kind === 'reply').map((template) => [template.name, template.inboxId]), [['Thanks', null]])
  assert.deepEqual([app.settings.inboxes, app.tickets.customViews], [[], []])
  assert.deepEqual(app.settings.agents.map((agent) => agent.name), ['Sam Birch'])
  assert.deepEqual([app.setup.setup.apiKeys.length, app.setup.setup.webhooks.map((one) => one.label)], [0, ['Mine']])
})

test('a new name given in one tab is taken over by the other, and saved a few times only', async () => {
  memory.clear()
  // Tabs of their own: those of the tests above would listen too.
  const plain = { ...localStorage }
  const window = Object.assign(new EventTarget(), { localStorage })
  Object.assign(globalThis, { window })
  let saves = 0
  localStorage.setItem = (key, value) => {
    if (memory.get(key) === value) return
    memory.set(key, value)
    saves++
    setTimeout(() => window.dispatchEvent(Object.assign(new Event('storage'), { key })))
  }
  const quiet = () => new Promise((resolve) => setTimeout(resolve, 150))
  try {
    const first = load()
    const id = signUp()
    first.accounts.switchTo(id)
    first.tickets.createTicket({ ...ticket, inboxId: '', assignee: first.settings.currentAgent.name })
    await quiet()
    const second = load()
    assert.equal(second.accounts.activeId, id)
    const names = () => [first, second].flatMap((tab) => [tab.rbac.currentUser?.name, tab.settings.currentAgent.name, tab.tickets.tickets[0]?.assignee])
    await quiet()

    // Asked by Da Vinci, while the owner has no name in Settings.
    saves = 0
    first.profile.setName('Tina Hill')
    await quiet()
    assert.deepEqual(names(), Array(6).fill('Tina Hill'))
    assert.ok(saves < 12, `${saves} saves`)

    saves = 0
    first.accounts.updateAccount(id, { owner: { ...first.accounts.activeAccount.owner!, name: 'Samantha Birch' } })
    await quiet()
    assert.deepEqual(names(), Array(6).fill('Samantha Birch'))
    assert.equal(second.accounts.activeAccount.owner?.name, 'Samantha Birch')
    assert.ok(saves < 12, `${saves} saves`)
  } finally {
    Object.assign(localStorage, { setItem: plain.setItem })
  }
})

test('tickets of an account signed up for before this: an opened sample goes, and the merchant’s own can be answered', async () => {
  memory.clear()
  const first = load()
  const samples = JSON.parse(JSON.stringify(first.tickets.tickets)) as typeof first.tickets.tickets
  const settings = JSON.parse(JSON.stringify({
    supportEmails: first.settings.supportEmails, replyTemplates: first.settings.replyTemplates, ticketTypes: first.settings.ticketTypes,
    tags: first.settings.tags, agents: first.settings.agents, inboxes: first.settings.inboxes,
  }))
  const id = signUp('Sam Birch')
  const dayBefore = (iso: string) => new Date(Date.parse(iso) - 86_400_000).toISOString()
  const [opened, answered] = samples.filter((one) => one.unread)
  Object.assign(opened!, { unread: false, createdAt: dayBefore(opened!.createdAt), updatedAt: dayBefore(opened!.updatedAt) })
  Object.assign(answered!, { unread: false, status: 'Closed' })
  // An account that starts now numbers its tickets from 1501, so its own can have a sample's number.
  const sameNumber = { ...samples.find((one) => one !== opened && one !== answered)!, subject: 'Mine', customer: 'Nadia', customerEmail: 'nadia@example.com' }
  const own = {
    ...sameNumber, id: 1600, number: '#1600', inboxId: 'support', assignee: 'Deepak Vaidya', thread: [],
    activities: [{ id: 1600001, actor: 'Deepak Vaidya', time: '2026-12-20T09:00:00Z', text: 'Ticket created' }],
  }
  const inbox = { ...settings.inboxes[0], id: 'own-inbox', name: 'Own inbox', acknowledgement: { enabled: false, fromEmailId: null, templateId: null } }
  memory.set(`mp.service.v1:${id}`, JSON.stringify({
    settings: { ...settings, inboxes: [...settings.inboxes, inbox] },
    desk: { tickets: [own, opened, answered, sameNumber], views: [] },
  }))

  const app = load()
  app.accounts.switchTo(id)
  await settle()
  assert.deepEqual(app.tickets.tickets.map((one) => one.id).sort(), [own.id, answered!.id, sameNumber.id].sort())
  assert.deepEqual([...new Set(app.tickets.tickets.map((one) => one.inboxId))], ['own-inbox'])
  const mine = app.tickets.find(own.id)!
  assert.deepEqual([mine.assignee, mine.activities[0]!.actor], ['Sam Birch', 'Sam Birch'])
})

test('a ticket in no inbox goes into the next one made, also when there is one already', async () => {
  memory.clear()
  const app = load()
  app.accounts.switchTo(signUp('Sam Birch'))
  await settle()
  app.settings.createInbox({ name: 'Support', description: '', crm: '' })
  const id = app.tickets.createTicket({ ...ticket, inboxId: 'gone' })
  const orders = app.settings.createInbox({ name: 'Orders', description: '', crm: '' })
  assert.equal(app.tickets.find(id)?.inboxId, orders)
})

test('a folder kept inside a sample folder is listed on its own', async () => {
  memory.clear()
  load()
  const id = signUp('Sam Birch')
  const folder = { id: 'campaigns-1000', name: 'Own child folder', parentId: 'cmp-seasonal', scope: 'campaigns', owner: 'Deepak Vaidya', privacy: 'shared' }
  memory.set(`mp.folders.v1:${id}`, JSON.stringify({ rows: [folder], removed: [], last: 1000 }))
  const app = load()
  app.accounts.switchTo(id)
  assert.deepEqual(useFoldersStore().foldersByScope('campaigns').map((one) => [one.name, one.parentId]), [['Own child folder', null]])
})
