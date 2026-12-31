import { onBeforeUnmount, onMounted } from 'vue'

/** Longer than a list takes to close, shorter than anybody needs to press the next key or button. */
const WHILE_IT_CLOSES = 500

/**
 * Vuetify (3.12) puts the focus back in a list field once its menu has closed, also when it closed because the person
 * clicked on another field: what they type next then goes to the list. With this, the field they clicked keeps it.
 */
export function useKeepClickedField() {
  let clicked: Element | null = null
  let at = 0
  const onPointer = (event: PointerEvent) => {
    clicked = (event.target as Element).closest('.v-input, input, textarea, [contenteditable="true"]')
    at = event.timeStamp
  }
  const onFocus = (event: FocusEvent) => {
    const list = (event.target as Element).closest('.v-select, .v-autocomplete, .v-combobox')
    if (list && clicked && clicked !== list && !list.contains(clicked) && event.timeStamp - at < WHILE_IT_CLOSES) (event.relatedTarget as HTMLElement | null)?.focus()
  }
  onMounted(() => {
    document.addEventListener('pointerdown', onPointer, true)
    document.addEventListener('focusin', onFocus, true)
  })
  onBeforeUnmount(() => {
    document.removeEventListener('pointerdown', onPointer, true)
    document.removeEventListener('focusin', onFocus, true)
  })
}
