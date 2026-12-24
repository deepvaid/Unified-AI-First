// Taking a widget off a dashboard, and Undo.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => void memory.set(key, value), removeItem: (key: string) => void memory.delete(key) }
Object.assign(globalThis, { localStorage, window: Object.assign(new EventTarget(), { navigator: { maxTouchPoints: 0, userAgent: '' }, localStorage }) })

const { createPinia, setActivePinia } = await import('pinia')
const { useDashboardsStore } = await import('@/stores/useDashboards')
const { settle } = await import('@/stores/dashboards/arrange')

test('Undo puts a removed widget back at its place, and the cards that closed up where they were', async () => {
  setActivePinia(createPinia())
  const store = useDashboardsStore()
  const account = '2000290'
  const id = `${account}-home`
  const board = () => store.getDashboardById(account, id)!.widgets
  const places = () => board().map(({ id: i, layout: { x, y, w, h } }) => ({ i, x, y, w, h }))
  const before = places()
  const gone = board().find((widget) => widget.title === 'Gross margin')!

  const putBack = store.removeWidget(account, id, gone.id)!
  assert.equal(board().length, before.length - 1)
  store.updateLayout(account, id, settle(places())) // as the grid does
  const added = store.addWidget(account, { dashboardId: id, type: 'kpi', title: 'Orders again', dataSource: 'commerce', metricId: 'commerce_orders' })!

  putBack()
  assert.deepEqual(places().filter((card) => card.i !== added.id), before)
  assert.ok(board().some((widget) => widget.id === added.id)) // added since: kept
  await new Promise((resolve) => setTimeout(resolve, 500)) // the store writes once things are quiet
  assert.ok(memory.get('mp.dashboard-hub.v35')!.includes(gone.id))
  putBack()
  assert.equal(board().length, before.length + 1) // twice is once

  assert.equal(store.removeWidget(account, id, 'nothing'), undefined)
})

test('Undo keeps a card the size it was given since, and leaves no card over another', () => {
  setActivePinia(createPinia())
  const store = useDashboardsStore()
  const account = '2000290'
  const id = `${account}-home`
  const board = () => store.getDashboardById(account, id)!.widgets
  const places = () => board().map(({ id: i, layout: { x, y, w, h } }) => ({ i, x, y, w, h }))
  const putBack = store.removeWidget(account, id, board().find((widget) => widget.title === 'Gross margin')!.id)!
  const chart = board().find((widget) => widget.title === 'Where each dollar goes')!
  store.updateLayout(account, id, settle(places().map((card) => (card.i === chart.id ? { ...card, h: card.h + 2 } : card))))
  putBack()
  assert.equal(board().find((widget) => widget.id === chart.id)!.layout.h, chart.layout.h + 2)
  const shown = settle(places())
  for (const a of shown) for (const b of shown) assert.ok(a === b || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${a.i} over ${b.i}`)
})
