import { nextTick } from 'vue'

/**
 * For the click of a "Move up" or "Move down" arrow. Moving an item to either end switches off
 * the arrow that was pressed, and a button switched off loses the keyboard: the item's other
 * arrow, the button beside it, takes it.
 */
export async function keepArrowFocus(event: Event): Promise<void> {
  const pressed = event.currentTarget as HTMLButtonElement
  await nextTick()
  if (!pressed.disabled) return
  const other = [pressed.previousElementSibling, pressed.nextElementSibling]
    .find((el): el is HTMLButtonElement => el instanceof HTMLButtonElement && !el.disabled && !!el.ariaLabel?.startsWith('Move '))
  other?.focus()
}
