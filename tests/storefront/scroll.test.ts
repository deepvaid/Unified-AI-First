import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { RouteLocationNormalized } from 'vue-router'
import { scrollBehavior } from '../../src/router/scroll.ts'

const STORE = '/accounts/2000290/sales_channels/vitaheal-demo/storefront'
type Place = { left: number; top: number }
const at = (name: string, path: string, query: Record<string, string> = {}): RouteLocationNormalized =>
  ({ name, path, query, fullPath: path } as unknown as RouteLocationNormalized)
const scrollFor = (to: RouteLocationNormalized, from: RouteLocationNormalized, saved: Place | null = null) =>
  scrollBehavior(to, from, saved)

test('a product or collection opened from the storefront starts at the top of its page', () => {
  const home = at('StorefrontHome', STORE)
  assert.deepEqual(scrollFor(at('StorefrontProduct', `${STORE}/products/unwind-2001`), home), { top: 0 })
  assert.deepEqual(scrollFor(at('StorefrontCollection', `${STORE}/collections/sleep`), home), { top: 0 })
  assert.deepEqual(scrollFor(at('StorefrontProduct', `${STORE}/products/balance-2008`), at('StorefrontProduct', `${STORE}/products/unwind-2001`)), { top: 0 })
})

test('a filter, sort or variant on the same storefront page keeps the place', () => {
  const sleep = at('StorefrontCollection', `${STORE}/collections/sleep`)
  assert.equal(scrollFor(at('StorefrontCollection', `${STORE}/collections/sleep`, { sort: 'price-asc' }), sleep), false)
  const results = at('StorefrontSearch', `${STORE}/search`, { q: 'sleep' })
  assert.equal(scrollFor(at('StorefrontSearch', `${STORE}/search`, { q: 'sleep', sort: 'price-asc' }), results), false)
})

test('a new search from the search page starts at the top of the new results', () => {
  const results = at('StorefrontSearch', `${STORE}/search`, { q: 'sleep' })
  assert.deepEqual(scrollFor(at('StorefrontSearch', `${STORE}/search`, { q: 'protein' }), results), { top: 0 })
})

test('back and forward return to where the page was', () => {
  const saved = { left: 0, top: 1840 }
  assert.deepEqual(scrollFor(at('StorefrontHome', STORE), at('StorefrontProduct', `${STORE}/products/unwind-2001`), saved), saved)
  assert.deepEqual(scrollFor(at('SalesOrders', '/accounts/2000290/commerce/sales-orders'), at('OrderDetail', '/accounts/2000290/commerce/sales-orders/1'), saved), saved)
})

test('an admin page opened from another starts at its top', () => {
  const orders = at('SalesOrders', '/accounts/2000290/commerce/sales-orders')
  assert.deepEqual(scrollFor(at('OrderDetail', '/accounts/2000290/commerce/sales-orders/1'), orders), { top: 0 })
  assert.deepEqual(scrollFor(at('OrderDetail', '/accounts/2000290/commerce/sales-orders/2'), at('OrderDetail', '/accounts/2000290/commerce/sales-orders/1')), { top: 0 })
})

test('a tab, filter or search on the same admin page keeps the place', () => {
  const orders = at('SalesOrders', '/accounts/2000290/commerce/sales-orders')
  assert.equal(scrollFor(at('SalesOrders', '/accounts/2000290/commerce/sales-orders', { tab: 'paid', q: 'maya' }), orders), false)
})

test('a link to a part of an admin page leaves the scrolling to that page', () => {
  const rates = { ...at('MaropayOverview', '/accounts/2000290/maropay'), hash: '#maropay-rates' }
  assert.equal(scrollFor(rates, at('StorePayments', '/accounts/2000290/sales_channels/1/payments')), false)
})

/**
 * A browser tab as vue-router drives it: a click leaves an entry with its place written on it
 * (`state.scroll`) and makes a new one; Back fires popstate while the old page is still on screen.
 * vue-router's own saved position, by history position and path, is passed in as it would be,
 * including the stale one it keeps when the same page is opened twice at the same position.
 */
async function tab() {
  const { scrollBehavior: behave, notePane, isReturning } = await import(`../../src/router/scroll.ts?tab=${Math.random()}`) as typeof import('../../src/router/scroll.ts')
  // What a framed page (Settings, the store editor) scrolls in place of the window.
  const pane = { scrollTop: 0 }
  /** How tall the page is now, on a window of 800. */
  const root = { scrollHeight: 100000 }
  ;(globalThis as { document?: unknown }).document = { querySelector: () => pane, documentElement: root }
  const entries: { path: string; state: Record<string, unknown> }[] = [{ path: STORE, state: { position: 0 } }]
  let index = 0
  let popstate: (() => void) | undefined
  let drawnAgain = false
  const routerSaved = new Map<string, Place>()
  const win = {
    scrollX: 0,
    scrollY: 0,
    innerHeight: 800,
    removeEventListener() {},
    history: {
      get state() { return entries[index]!.state },
      replaceState(state: Record<string, unknown>) { entries[index]!.state = state },
    },
    addEventListener(type: string, listener: () => void) { if (type === 'popstate') popstate = listener },
  }
  ;(globalThis as { window?: unknown }).window = win
  const page = (path: string) => path.startsWith(STORE)
    ? at(path.includes('/products/') ? 'StorefrontProduct' : 'StorefrontHome', path)
    // An editor keeps its component when what it made gets an address of its own.
    : { ...at(path, path), matched: [{ components: { default: path.includes('/rules/') ? 'RuleEditor' : path } }] } as unknown as RouteLocationNormalized
  const land = (to: string, from: string, saved: Place | null) => {
    const place = behave(page(to), page(from), saved) as Place | { top: number } | false
    if (place) win.scrollY = place.top
    return place
  }
  const go = (delta: number) => {
    const from = entries[index]!
    notePane()
    index += delta
    popstate?.()
    // The page asks while it is being drawn, before the scroll is set.
    drawnAgain = isReturning()
    routerSaved.set(`${index - delta}${from.path}`, { left: 0, top: win.scrollY })
    const to = entries[index]!
    const key = `${index}${to.path}`
    const saved = routerSaved.get(key) ?? (to.state.scroll as Place | undefined) ?? null
    routerSaved.delete(key)
    return land(to.path, from.path, saved)
  }
  return {
    pane,
    root,
    /** What a list asks before it shows its loading rows. */
    drawnAgain: () => drawnAgain,
    isReturning,
    scrollTo(top: number) { win.scrollY = top },
    /** `router.replace`: another address in the same history entry, which keeps its state. */
    replace(path: string) {
      const from = entries[index]!
      notePane()
      entries[index] = { path, state: from.state }
      return land(path, from.path, null)
    },
    click(path: string) {
      const from = entries[index]!
      notePane()
      from.state = { ...from.state, scroll: { left: 0, top: win.scrollY } }
      entries.splice(index + 1)
      entries.push({ path, state: { position: index + 1 } })
      index++
      return land(path, from.path, null)
    },
    back() { return go(-1) },
    forward() { return go(1) },
    done() {
      delete (globalThis as { window?: unknown }).window
      delete (globalThis as { document?: unknown }).document
    },
  }
}

test('back returns to a product opened a second time, not to where its first visit was left', async () => {
  const t = await tab()
  t.click(`${STORE}/products/unwind-2001`)
  t.back()
  t.click(`${STORE}/products/unwind-2001`)
  t.scrollTo(1200)
  t.click(`${STORE}/products/nasal-strips-2005`)
  assert.deepEqual(t.back(), { left: 0, top: 1200 })
  t.done()
})

test('back to a page left at its top comes back at its top, even if an earlier visit read it to the bottom', async () => {
  const t = await tab()
  t.click(`${STORE}/products/unwind-2001`)
  t.scrollTo(2900)
  t.back()
  t.click(`${STORE}/products/unwind-2001`)
  t.click(`${STORE}/collections/sleep`)
  assert.deepEqual(t.back(), { left: 0, top: 0 })
  t.done()
})

test('forward returns to where back left the page', async () => {
  const t = await tab()
  t.scrollTo(900)
  t.click(`${STORE}/products/unwind-2001`)
  t.scrollTo(640)
  assert.deepEqual(t.back(), { left: 0, top: 900 })
  t.scrollTo(300)
  assert.deepEqual(t.forward(), { left: 0, top: 640 })
  assert.deepEqual(t.back(), { left: 0, top: 300 })
  t.done()
})

test('an admin page that gives itself another address keeps its place; one that hands over to another page does not', async () => {
  const t = await tab()
  t.click('/rules/new')
  t.scrollTo(500)
  assert.equal(t.replace('/rules/12'), false)
  assert.deepEqual(t.replace('/campaigns/12/report'), { top: 0 })
  t.done()
})

test('a page in a frame of its own opens at its top, and comes back where it was', async () => {
  const t = await tab()
  t.click('/settings/roles')
  t.pane.scrollTop = 700
  t.click('/settings/security')
  assert.equal(t.pane.scrollTop, 0)
  t.pane.scrollTop = 90
  t.back()
  assert.equal(t.pane.scrollTop, 700)
  t.forward()
  assert.equal(t.pane.scrollTop, 90)
  t.done()
})

test('a list knows it is come back to, so it is drawn at its full length for the place it was left at', async () => {
  const t = await tab()
  t.click('/commerce/orders')
  t.scrollTo(541)
  t.click('/commerce/orders/140')
  assert.equal(t.isReturning(), false)
  assert.deepEqual(t.back(), { left: 0, top: 541 })
  assert.equal(t.drawnAgain(), true)
  assert.equal(t.isReturning(), false)
  t.done()
})

test('back to a page whose cards are not drawn yet waits until it is long enough', async () => {
  const t = await tab()
  t.click('/dashboard')
  t.scrollTo(2500)
  t.click('/orders')
  t.root.scrollHeight = 818
  const place = t.back() as unknown as Promise<Place>
  assert.ok(place instanceof Promise)
  setTimeout(() => { t.root.scrollHeight = 5018 }, 50)
  assert.deepEqual(await place, { left: 0, top: 2500 })
  t.done()
})

test('a page left again while it is still being drawn is not scrolled', async () => {
  const t = await tab()
  t.click('/dashboard')
  t.scrollTo(2500)
  t.click('/orders')
  t.root.scrollHeight = 818
  const place = t.back() as unknown as Promise<Place | false>
  t.click('/contacts')
  assert.equal(await place, false)
  t.done()
})

test('a page of the menu that is a view of another one opens at its top', () => {
  const inventory = at('Inventory', '/commerce/2000290/inventory')
  assert.deepEqual(scrollFor(at('Inventory', '/commerce/2000290/inventory', { view: 'stocktakes' }), inventory), { top: 0 })
})
