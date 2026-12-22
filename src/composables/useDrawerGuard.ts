import { computed, ref, watch, type Ref } from 'vue'

/**
 * Unsaved-input guard for a drawer that collects input (MpDrawerWrapper).
 *
 * The form is remembered the moment the drawer opens, so set the form *before* opening it. While the
 * drawer is open and the form has changed, `dirty` feeds the drawer's `guarded` prop; Escape, the X, the
 * scrim and the footer's Cancel all call `requestClose`, which asks first when there is something to lose.
 * Bind `confirmDiscard` to an MpConfirmDialog whose `@confirm` is `discard`.
 */
export function useDrawerGuard(open: Ref<boolean>, state: () => unknown) {
  const openedWith = ref('')
  watch(open, (isOpen) => {
    if (isOpen) openedWith.value = JSON.stringify(state())
  }, { flush: 'sync' })

  const dirty = computed(() => open.value && JSON.stringify(state()) !== openedWith.value)
  const confirmDiscard = ref(false)

  function requestClose() {
    if (dirty.value) confirmDiscard.value = true
    else open.value = false
  }
  function discard() {
    open.value = false
  }

  return { dirty, confirmDiscard, requestClose, discard }
}
