import { nextTick } from 'vue'

/**
 * For the click of a "Move up" or "Move down" arrow. Moving an item takes it out of the page for a
 * moment, so the arrow that was pressed loses the keyboard and gets it back here. At either end that
 * arrow is switched off: the item's other arrow, the button beside it, takes it.
 */
export async function keepArrowFocus(event: Event): Promise<void> {
  const pressed = event.currentTarget as HTMLButtonElement
  await nextTick()
  if (!pressed.disabled) return pressed.focus()
  const other = [pressed.previousElementSibling, pressed.nextElementSibling]
    .find((el): el is HTMLButtonElement => el instanceof HTMLButtonElement && !el.disabled && !!el.ariaLabel?.startsWith('Move '))
  other?.focus()
}
