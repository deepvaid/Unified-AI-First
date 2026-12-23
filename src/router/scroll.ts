import type { RouteLocationNormalized, RouterScrollBehavior } from 'vue-router'

type Place = { left: number; top: number }

/**
 * Where each history entry was when the shopper left it with Back or Forward, by an id this file
 * stamps on the entry. vue-router keeps its own copy by history position and path, and never clears
 * it when a later click lands on the same position and path (open a product, Back, open it again), so
 * its saved position can be the first visit's. A click writes the right place on the entry itself
 * (`history.state.scroll`), so only Back and Forward need this.
 */
const placeOf = new Map<string, Place>()
let current: string | undefined
let leftAt: Place | undefined
let made = 0
let listening = false

/**
 * A page with a rail beside it (Settings, the store editor) scrolls in a pane of its own, marked
 * `data-page-scroll`, not with the window. The router knows nothing of it, so its place is kept here.
 */
const paneOf = new Map<string, number>()
let paneLeftAt = 0
const pane = () => typeof document === 'undefined' ? null : document.querySelector('[data-page-scroll]')
function scrollPane(top: number) {
  const el = pane()
  if (el) el.scrollTop = top
}
/** Before a navigation, while the page being left is still on screen. */
export function notePane() {
  paneLeftAt = pane()?.scrollTop ?? 0
}

/** While a page is being drawn: whether Back or Forward led to it. */
export const isReturning = () => leftAt !== undefined

/** Notes the entry a navigation landed on: whether the visitor came back to it, and whether it is the same entry under another address. */
function land(): { entry: string; returned: boolean; replaced: boolean } | undefined {
  if (typeof window === 'undefined' || !window.history.state) return undefined
  if (!listening) {
    listening = true
    // Runs before vue-router navigates, while the page being left is still on screen.
    window.addEventListener('popstate', () => { leftAt = { left: window.scrollX, top: window.scrollY } })
  }
  const state = window.history.state as { entry?: string }
  const returned = !!state.entry && state.entry !== current
  const replaced = !!state.entry && state.entry === current
  if (current && state.entry !== current) {
    // Left with Back or Forward: keep its place. Left with a click: the entry holds it, and any kept place is stale.
    if (returned && leftAt) placeOf.set(current, leftAt)
    else placeOf.delete(current)
    paneOf.set(current, paneLeftAt)
  }
  leftAt = undefined
  if (!state.entry) window.history.replaceState({ ...state, entry: `${Date.now().toString(36)}-${++made}` }, '')
  current = (window.history.state as { entry: string }).entry
  return { entry: current, returned, replaced }
}

/**
 * A place to return to, once the page is long enough to have it: the dashboard's cards take their
 * height a moment after the page is drawn, and the browser cuts a scroll past the end. Not waited for
 * beyond a second, nor once the visitor has scrolled or gone on.
 */
function onceLongEnough(place: Place, entry: string): Place | false | Promise<Place | false> {
  const root = document.documentElement
  const fits = () => !root || root.scrollHeight - window.innerHeight >= place.top
  if (fits()) return place
  return new Promise((resolve) => {
    const until = Date.now() + 1000
    let moved = false
    const stop = () => { moved = true }
    window.addEventListener('wheel', stop, { once: true, passive: true })
    window.addEventListener('touchmove', stop, { once: true, passive: true })
    const look = () => {
      if (!moved && current === entry && !fits() && Date.now() < until) return void setTimeout(look, 16)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchmove', stop)
      resolve(moved || current !== entry ? false : place)
    }
    look()
  })
}

/** The part of the app that draws a page: an editor's is the same before and after what it made has an address. */
const pageOf = (route: RouteLocationNormalized) => route.matched[route.matched.length - 1]?.components?.default

/**
 * Where the page scrolls after a navigation. Back and forward return to where it was. Another page
 * opens at its top, on a storefront and in the admin; a new filter, tab, sort or variant on the same
 * page keeps the place. So does an admin page that puts another address in the place of its own, and
 * on a storefront a new search starts at the top.
 */
export const scrollBehavior: RouterScrollBehavior = (to, from, savedPosition) => {
  const landed = land()
  if (landed?.returned) {
    scrollPane(paneOf.get(landed.entry) ?? 0)
    const place = placeOf.get(landed.entry) ?? (window.history.state.scroll as Place | null | undefined) ?? savedPosition
    placeOf.delete(landed.entry)
    if (place) return onceLongEnough(place, landed.entry)
  } else if (savedPosition) return savedPosition
  if (!String(to.name ?? '').startsWith('Storefront')) {
    // Stocktakes is Inventory's address with ?view=stocktakes, and a page of its own in the menu.
    if ((to.path === from.path && to.query.view === from.query.view) || (landed?.replaced && pageOf(to) === pageOf(from))) return false
    // A link to a part of a page: the page brings that part into view itself.
    if (to.hash) return false
    if (!landed?.returned) scrollPane(0)
    return { top: 0 }
  }
  // The sticky header can search again from far down the last results: new results start at the top.
  const newSearch = to.name === 'StorefrontSearch' && String(to.query.q ?? '') !== String(from.query.q ?? '')
  return to.path !== from.path || newSearch ? { top: 0 } : false
}
