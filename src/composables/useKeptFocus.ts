import { onBeforeUnmount, onMounted, type Ref } from 'vue'

/**
 * Keyboard focus never falls off the page. A control that goes away or switches itself off as it is pressed
 * (Interrupt, a quick reply, Save segment) left the keyboard on nothing, at the top of the document. The next
 * control of its card takes it, else `next`.
 *
 * Only for the keyboard: a control pressed by mouse or touch did not show focus, and moving it to a message box
 * would open a phone's keyboard.
 */
export function useKeptFocus(root: Ref<HTMLElement | null>, next: () => HTMLElement | null | undefined) {
  const CARD = '.v-card, article'
  let held: HTMLElement | null = null
  let card: Element | null = null
  let watcher: MutationObserver | null = null
  let queued = false

  function onFocusIn(event: FocusEvent) {
    const target = event.target as HTMLElement
    held = target.matches(':focus-visible') ? target : null
    card = held?.closest(CARD) ?? null
  }

  const gone = (element: HTMLElement) => !element.isConnected || element.matches(':disabled')

  function check() {
    queued = false
    if (!held || !gone(held)) return
    const active = document.activeElement
    const lost = !active || active === document.body || active === held
    const inCard = card?.isConnected ? card.querySelector<HTMLElement>('button:enabled, a[href]') : null
    held = null
    if (lost) (inCard ?? next())?.focus()
  }

  onMounted(() => {
    root.value?.addEventListener('focusin', onFocusIn)
    watcher = new MutationObserver(() => {
      if (queued || !held || !gone(held)) return
      queued = true
      requestAnimationFrame(check) // after a card that knows better has moved it itself
    })
    if (root.value) watcher.observe(root.value, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] })
  })
  onBeforeUnmount(() => {
    root.value?.removeEventListener('focusin', onFocusIn)
    watcher?.disconnect()
  })
}
