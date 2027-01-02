import { onBeforeUnmount, ref } from 'vue'

/** Longer than a slow double click takes. */
const WAIT = 600

/**
 * For a decision whose button makes way for the next one in the same place: the second click of a double click would
 * press that too, so that one waits a moment. `press()` when the first is pressed, `:disabled="fresh"` on what follows.
 */
export function useNewButton() {
  const fresh = ref(false)
  let timer = 0
  function press() {
    fresh.value = true
    clearTimeout(timer)
    timer = window.setTimeout(() => { fresh.value = false }, WAIT)
  }
  onBeforeUnmount(() => clearTimeout(timer))
  return { fresh, press }
}
