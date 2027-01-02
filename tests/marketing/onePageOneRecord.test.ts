// One page, one record: a page that Vue would keep for the next record or account is started afresh, asks
// first when it holds unsaved changes, and stays as it is when it only changes its own address. Run with
// the app's own guard and key, in a page tree without a browser.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

// As much of a browser's history as the router reads.
const entries = [{ url: '/', state: null as unknown }]
const history = {
  get length() { return entries.length },
  get state() { return entries.at(-1)!.state },
  pushState: (state: unknown, _title: string, url: string) => { entries.push({ url, state }) },
  replaceState: (state: unknown, _title: string, url: string) => { entries[entries.length - 1] = { url, state } },
}
const location = { protocol: 'http:', host: 'app.test', pathname: '/', search: '', hash: '' }
Object.assign(globalThis, { history, location, window: Object.assign(new EventTarget(), { history, location }) })

const { createRenderer, defineComponent, h, nextTick, ref } = await import('vue')
const { createRouter, createWebHistory, RouterView, useRoute } = await import('vue-router')
// Only now: a document at import time makes the libraries expect a whole browser.
Object.assign(globalThis, { document: new EventTarget() })
const { countPages, pageKey } = await import('@/router/pageKey')
const { useDirtyLeaveGuard } = await import('@/composables/useDirtyLeaveGuard')

type Host = { parent: Host | null }
const { createApp } = createRenderer<Host, Host>({
  patchProp: () => {}, insert: (el, parent) => { el.parent = parent }, remove: (el) => { el.parent = null },
  createElement: () => ({ parent: null }), createText: () => ({ parent: null }), createComment: () => ({ parent: null }),
  setText: () => {}, setElementText: () => {}, parentNode: (el) => el.parent, nextSibling: () => null,
})

async function open(path: string) {
  let opened = 0
  let page!: { record: string; edited: ReturnType<typeof ref<boolean>>; guard: ReturnType<typeof useDirtyLeaveGuard> }
  // A form filled once, when the page starts, as the wizards and editors are.
  const Editor = defineComponent({
    setup() {
      const { params, query } = useRoute()
      opened++
      const edited = ref(false)
      page = { record: `${params.accountId}/${params.id ?? query.id ?? 'new'}`, edited, guard: useDirtyLeaveGuard(edited) }
      return () => h('form')
    },
  })
  const router = createRouter({
    history: createWebHistory('/'),
    routes: [
      { path: '/:accountId/campaigns/new', name: 'CreateCampaign', component: Editor },
      { path: '/:accountId/segments/new', name: 'CreateSegment', component: Editor },
      { path: '/:accountId/segments/:id', name: 'EditSegment', component: Editor },
      { path: '/:accountId/dashboard/:id', name: 'Dashboard', component: { ...Editor }, meta: { samePage: true } },
    ],
  })
  countPages(router)
  await router.push(path)
  createApp({ setup: () => () => h(RouterView, { key: pageKey.value }) }).use(router).mount({ parent: null })
  const go = async (to: string, how: 'push' | 'replace' = 'push') => { await router[how](to); await nextTick() }
  return { router, go, page: () => page, opened: () => opened }
}

test('another record, a new one, and the same one in another account each start the page afresh', async () => {
  const app = await open('/1/segments/5')
  assert.equal(app.page().record, '1/5')
  await app.go('/1/segments/6')
  assert.equal(app.page().record, '1/6')
  await app.go('/1/segments/new')
  assert.equal(app.page().record, '1/new')
  await app.go('/1/campaigns/new?id=12')
  await app.go('/1/campaigns/new')
  assert.equal(app.page().record, '1/new')
  await app.go('/1/campaigns/new?id=12')
  await app.go('/2/campaigns/new?id=12')
  assert.equal(app.page().record, '2/12')
})

test('a tab, a filter, a page’s own new address and a page that follows its address keep the page', async () => {
  const app = await open('/1/campaigns/new')
  await app.go('/1/campaigns/new?tab=content')
  await app.go('/1/campaigns/new?tab=content&id=77', 'replace')
  await app.go('/1/campaigns/new?id=77')
  assert.equal(app.opened(), 1)
  await app.go('/1/dashboard/1')
  await app.go('/1/dashboard/2')
  assert.equal(app.opened(), 2)
})

test('unsaved changes are asked about before another record or account opens, and not for a tab', async () => {
  const app = await open('/1/segments/5')
  app.page().edited.value = true
  await app.go('/1/segments/5?tab=rules')
  assert.equal(app.page().guard.confirmLeave.value, false)
  await app.go('/2/segments/5')
  assert.equal(app.page().guard.confirmLeave.value, true)
  assert.equal(app.router.currentRoute.value.params.accountId, '1')
  assert.equal(app.page().record, '1/5')
  app.page().guard.discardAndLeave()
  await new Promise((done) => setTimeout(done, 20))
  assert.equal(app.page().record, '2/5')
  assert.equal(app.page().edited.value, false)
})

test('leave given for one change of address is not kept for the next', async () => {
  const app = await open('/1/campaigns/new')
  app.page().edited.value = true
  app.page().guard.allowNextLeave()
  await app.go('/1/campaigns/new?id=77', 'replace')
  assert.equal(app.opened(), 1)
  await app.go('/1/segments/new')
  assert.equal(app.page().guard.confirmLeave.value, true)
  assert.equal(app.router.currentRoute.value.name, 'CreateCampaign')
})

test('a page and a dialog over it that both hold something ask once', async () => {
  let parts!: ReturnType<typeof useDirtyLeaveGuard>[]
  const edited = [ref(true), ref(true)]
  const Dialog = defineComponent({ setup() { parts.push(useDirtyLeaveGuard(edited[1]!, { anyChange: true })); return () => h('dialog') } })
  const Page = defineComponent({ setup() { parts = [useDirtyLeaveGuard(edited[0]!)]; return () => h(Dialog) } })
  const router = createRouter({ history: createWebHistory('/'), routes: [{ path: '/form', component: Page }, { path: '/other', component: { render: () => h('main') } }] })
  await router.push('/form')
  createApp({ setup: () => () => h(RouterView) }).use(router).mount({ parent: null })
  const open = () => parts.filter((one) => one.confirmLeave.value)
  await router.push('/other')
  assert.deepEqual([router.currentRoute.value.path, open().length], ['/form', 1])
  open()[0]!.discardAndLeave()
  await new Promise((done) => setTimeout(done, 20))
  assert.deepEqual([router.currentRoute.value.path, open().length], ['/other', 0], 'one yes is for both')
})
