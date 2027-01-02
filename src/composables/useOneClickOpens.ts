import { onBeforeUnmount, watch } from 'vue'

/** Longer than a slow double click takes, and sooner than anybody means to close what they have just opened. */
const WAIT = 400

/** Beside a dialog or a drawer: the dimmed page, or the empty frame around the panel. */
const isBeside = (target: EventTarget | null): boolean =>
  target instanceof Element && (target.matches('.v-overlay__scrim, .v-navigation-drawer__scrim, .v-overlay, .v-overlay__content'))

/** Before anybody else hears of it: it closes nothing, and does not take the focus from the field that has it. */
function swallow(event: Event) {
  if (!isBeside(event.target)) return
  event.preventDefault()
  event.stopImmediatePropagation()
}

/**
 * For a dialog or a drawer, so that a double click opens it as one click does: the second click lands beside what the
 * first one opened, and would close it again. Only such a click is left out, and only for a moment. Escape and Back
 * work from the start.
 */
export function useOneClickOpens(isOpen: () => boolean) {
  let timer = 0
  const listen = (on: boolean) => {
    for (const type of ['pointerdown', 'mousedown', 'click'] as const) {
      if (on) window.addEventListener(type, swallow, true)
      else window.removeEventListener(type, swallow, true)
    }
  }
  function stop() {
    clearTimeout(timer)
    listen(false)
  }
  watch(isOpen, (open) => {
    if (typeof window === 'undefined') return
    stop()
    if (!open) return
    listen(true)
    timer = window.setTimeout(stop, WAIT)
  }, { immediate: true, flush: 'sync' })
  onBeforeUnmount(stop)
}
