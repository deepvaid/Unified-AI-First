import { nextTick } from 'vue'

const MODAL = '.v-dialog.v-overlay--active, .mp-drawer-wrapper.v-navigation-drawer--active'
const CLOSED_DRAWER = '.mp-drawer-wrapper:not(.v-navigation-drawer--active)'

const isShown = (el: HTMLElement) => el.isConnected && el.getClientRects().length > 0
const isOff = (el: Element) => el.matches(':disabled')

/** The button a menu opened from, given anything inside that menu. */
function menuButton(el: Element): HTMLElement | null {
  const id = el.closest('.v-menu')?.id
  return id ? document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(id)}"]`) : null
}

/**
 * What to give focus back to later, first choice first: what has it now, then, as an item of a menu
 * is gone once its menu closes, the button of that menu (and of the menu that one is in).
 */
export function focusTrail(): HTMLElement[] {
  const trail: HTMLElement[] = []
  let el = document.activeElement as HTMLElement | null
  while (el) {
    trail.push(el)
    el = menuButton(el)
  }
  return trail
}

/** Focus the page's heading, unless a dialog or drawer is open in front of it. */
function focusHeading() {
  if (document.querySelector(MODAL)) return
  const heading = [...document.querySelectorAll<HTMLElement>('h1, .mp-page-header__title')].find(isShown)
  if (!heading) return
  heading.tabIndex = -1
  heading.focus({ preventScroll: true })
}

/** Give focus back to what opened a dialog or drawer, or to the page's heading when that is gone or turned off. */
export function returnFocus(trail: HTMLElement[]) {
  const target = trail.find((el) => isShown(el) && !isOff(el))
  if (target) target.focus()
  else focusHeading()
}

/** After an action that takes its own button off the page, or turns it off (Refund, once all is refunded), or what opened a drawer: a keyboard goes on from the page's heading. */
export async function keepFocusOnPage() {
  await nextTick()
  const el = document.activeElement
  if (!el || el === document.body || isOff(el) || el.closest(CLOSED_DRAWER)) focusHeading()
}

/** `onBeforeLeave` of every v-menu (maropostTheme): a menu closed from inside gives focus back to its button. */
export function returnFocusToMenuButton(content: Element) {
  if (content.contains(document.activeElement)) menuButton(content)?.focus()
}
