// Forms, landing pages, lead ads, images and apps of an account someone signed up for: its own, empty at
// first and kept, while the demo company keeps the rows it came with.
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
const { useCdpEntitiesStore } = await import('@/stores/useCdpEntities')
const { useFormsStore, newFormDefaults } = await import('@/stores/useForms')
const { useImagesStore } = await import('@/stores/useImages')
const { useLandingPagesStore, LANDING_TEMPLATES } = await import('@/stores/useLandingPages')
const { useSocialLeadsStore } = await import('@/stores/useSocialLeads')
const { APPS, CONNECTED_APPS, appsFor } = await import('@/navigation/apps')

const DEMO = '2000290'
/** The app as a page load leaves it: what the browser kept is still there. */
const load = () => {
  createApp({}).use(createPinia())
  return { accounts: useAccountsStore(), forms: useFormsStore(), images: useImagesStore(), landing: useLandingPagesStore(), leads: useSocialLeadsStore() }
}
type App = ReturnType<typeof load>
const signUp = (companyName: string) => usePlgStore().createTrialAccount({ firstName: '', lastName: '', email: 'sam@example.com', companyName, ownerName: null })
const counts = ({ forms, images, landing, leads }: App) => [forms.forms, images.items, landing.pages, landing.savedTemplates, leads.leadAds].map((rows) => rows.length)
const rows = ({ forms, images, landing, leads }: App) => JSON.stringify([forms.forms, images.items, landing.pages, landing.savedTemplates, leads.leadAds, forms.subscriptionLists, leads.facebookPages])

test('a new account has none of the demo company’s forms, pages, images or lead ads, and keeps its own', async () => {
  memory.clear()
  let app = load()
  app.accounts.switchTo(DEMO)
  const demo = rows(app)
  assert.deepEqual(counts(app), [12, 12, 20, 3, 4])

  const birch = signUp('Birch Supply')
  app.accounts.switchTo(birch)
  assert.deepEqual(counts(app), [0, 0, 0, 0, 0])

  app.forms.createForm(newFormDefaults({ name: 'Join us' }))
  const page = app.landing.create({ name: 'Spring', url: '', editorType: 'dnd' })
  app.landing.saveAsTemplate(page)
  app.images.addImages(['birch.png'])
  assert.deepEqual(counts(app), [1, 1, 1, 1, 0])
  assert.match(app.images.cdnLink(app.images.items[0]!), new RegExp(`account_${birch}/`))
  await nextTick()
  app.accounts.switchTo(DEMO)
  assert.equal(rows(app), demo)
  assert.match(app.images.cdnLink(app.images.items[0]!), /account_2000290\//)

  app = load()
  app.accounts.switchTo(birch)
  assert.deepEqual(counts(app), [1, 1, 1, 1, 0])
  assert.equal(app.forms.forms[0]!.name, 'Join us')
  assert.equal(app.landing.pages[0]!.name, 'Spring')
})

test('a form of a new account adds people to the account’s own contact lists', () => {
  memory.clear()
  const app = load()
  app.accounts.switchTo(DEMO)
  assert.deepEqual(app.forms.subscriptionLists.map(({ id }) => id), ['newsletter', 'vip', 'master', 'promo'])
  app.accounts.switchTo(signUp('Birch Supply'))
  assert.deepEqual(app.forms.subscriptionLists.map(({ id }) => id), useCdpEntitiesStore().lists.map(({ id }) => String(id)))
})

test('a new account has connected no Facebook Page and no app; the demo company has', () => {
  memory.clear()
  const app = load()
  app.accounts.switchTo(DEMO)
  assert.equal(app.leads.metaConnected, true)
  app.accounts.switchTo(signUp('Birch Supply'))
  assert.equal(app.leads.metaConnected, false)

  assert.equal(appsFor(false), APPS)
  assert.equal(CONNECTED_APPS.length, 3)
  assert.deepEqual(appsFor(true).map(({ id, connected }) => [id, connected]), APPS.map(({ id }) => [id, false]))
  assert.ok(LANDING_TEMPLATES.length > 0)
})
