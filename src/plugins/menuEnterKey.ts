/**
 * Enter on a button or link inside a v-menu presses it.
 *
 * A menu that stays open on click (`:close-on-content-click="false"`) cancels Enter, and closes when
 * the focus is on its last control, so its buttons only answered to Space. Taking the key before the
 * menu sees it covers every menu; list items handle Enter themselves and are left alone.
 */
export function installMenuEnterKey() {
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const control = event.target
    if (!(control instanceof HTMLElement) || !control.matches('.v-menu :is(button, a[href])')) return
    event.preventDefault()
    event.stopPropagation()
    control.click()
  }, true)
}
