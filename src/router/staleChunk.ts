import { isNavigationFailure, NavigationFailureType, type Router } from 'vue-router'
import { readStored, writeStored } from '../utils/browserStorage.ts'

// After a deploy, a tab that still holds the previous index.html asks for route
// chunks whose hashed files no longer exist, and the routed view renders blank.
// Loading the page that was asked for afresh brings the new version with it. It must
// be ONCE: if the chunk is missing for any other reason, an unconditional reload
// becomes an endless refresh (that happened on 2026-09-16). So at most once a minute
// in a tab, whatever the address: two broken pages that lead to each other end too.
const CHUNK_RELOAD_KEY = 'mp.chunk-reload'
const CHUNK_RELOAD_WINDOW_MS = 60_000
const CHUNK_ERROR_RE = /Failed to fetch dynamically imported module|Importing a module script failed|Couldn't resolve component|error loading dynamically imported module|preload/i

/** Loads the wanted page afresh when a file of it is gone; `onGivenUp` when that was just tried and did not help. */
export function recoverFromStaleChunks(router: Router, onGivenUp: () => void): void {
  /** The page being opened, else the one on screen. */
  let wanted = ''
  let opening = false
  /** A file was missing while a page was being opened: dealt with once the router is done with it. */
  let missing = false
  let handled = false

  const address = () => window.location.pathname + window.location.search + window.location.hash

  function recover(steppingBack = false): void {
    // A page can miss several files at once.
    if (handled) return
    handled = true
    const reloadedAt = Number(readStored(CHUNK_RELOAD_KEY, 'sessionStorage')) || 0
    // Only when the browser can remember that it did: with storage blocked it would never end.
    if (Date.now() - reloadedAt < CHUNK_RELOAD_WINDOW_MS || !writeStored(CHUNK_RELOAD_KEY, String(Date.now()), 'sessionStorage')) {
      onGivenUp()
      return
    }
    const page = wanted
    // Assigning the address one is at would only scroll when it has a hash.
    const load = () => (page === address() ? window.location.reload() : window.location.assign(page))
    // The router's step back would cut a load off that has started.
    if (steppingBack) window.addEventListener('popstate', load, { once: true })
    else load()
  }

  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    if (opening) missing = true
    else recover()
  })

  router.beforeEach((to) => {
    wanted = to.fullPath
    opening = true
    missing = handled = false
  })

  router.afterEach((_to, _from, failure) => {
    // Another page is being opened instead.
    if (isNavigationFailure(failure, NavigationFailureType.cancelled)) return
    wanted = router.currentRoute.value.fullPath
    opening = false
    // The page opened without a part of it, such as its styles.
    if (missing) recover()
  })

  router.onError((err, to, from) => {
    // After the browser's Back or Forward the address is the wanted page's already, and the router
    // steps back to the page on screen. On a tab's first page there is nothing to step back to.
    if (CHUNK_ERROR_RE.test(String((err as Error)?.message ?? err))) recover(from.matched.length > 0 && address() === to.fullPath)
    else console.error('[Router Error]', err)
    if (wanted !== to.fullPath) return
    // The page on screen stays, so a file missing from now on is one of its own.
    wanted = router.currentRoute.value.fullPath
    opening = false
  })
}
