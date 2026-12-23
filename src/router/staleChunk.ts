import type { Router } from 'vue-router'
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
  let handled = false

  function recover(): void {
    // Vite and the router both report the same missing file.
    if (handled) return
    handled = true
    const reloadedAt = Number(readStored(CHUNK_RELOAD_KEY, 'sessionStorage')) || 0
    // Only when the browser can remember that it did: with storage blocked it would never end.
    if (Date.now() - reloadedAt < CHUNK_RELOAD_WINDOW_MS || !writeStored(CHUNK_RELOAD_KEY, String(Date.now()), 'sessionStorage')) {
      onGivenUp()
      return
    }
    // Assigning the address one is at would only scroll when it has a hash.
    const { pathname, search, hash } = window.location
    if (wanted === pathname + search + hash) window.location.reload()
    else window.location.assign(wanted)
  }

  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    recover()
  })

  router.beforeEach((to) => {
    wanted = to.fullPath
    handled = false
  })

  router.onError((err, to) => {
    if (CHUNK_ERROR_RE.test(String((err as Error)?.message ?? err))) recover()
    else console.error('[Router Error]', err)
    // The page on screen stays, so a file missing from now on is one of its own.
    if (wanted === to.fullPath) wanted = router.currentRoute.value.fullPath
  })
}
