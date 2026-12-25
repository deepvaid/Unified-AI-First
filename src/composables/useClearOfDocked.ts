import { nextTick, onBeforeUnmount, ref, watch, type Ref } from 'vue'

// Messages rest at the foot of the window, where a drawer, a wizard, a builder's panel or a message box docks
// its buttons. They used to rise for the footers named in a list, and every footer not on the list was covered.
// So a stack looks for itself: while a message shows, it stays above any control docked where it would rest.
// What scrolls with the page is left alone: it can be scrolled clear.

function isDocked(el: Element): boolean {
  for (let node: Element | null = el; node && node !== document.documentElement; node = node.parentElement) {
    const { position, overflowY } = getComputedStyle(node)
    if (position === 'fixed' || position === 'sticky') return true
    if (/auto|scroll/.test(overflowY) && node.scrollHeight > node.clientHeight) return false
  }
  return document.documentElement.scrollHeight <= window.innerHeight
}

/** A drawer that is sliding away takes its buttons with it. */
const CLOSING_DRAWER = '.v-navigation-drawer:not(.v-navigation-drawer--active)'

/**
 * The top of the docked controls under a stack's resting place, up from the window's bottom; 0 with none.
 * `inset` is how far above the window's bottom the lowest message rests. With `climb`, what is docked above
 * those controls is cleared as well (the suggestions over a message box).
 */
export function useClearOfDocked(stack: Ref<HTMLElement | null>, showing: () => boolean, inset: () => number, climb = false) {
  const dockedTop = ref(0)

  function findDocked() {
    if (!stack.value) return
    const { left, right } = stack.value.getBoundingClientRect()
    const height = stack.value.lastElementChild?.getBoundingClientRect().height ?? 0
    // By their boxes and not by what a click would hit: a button that is still off is covered just the same.
    const docked = [...document.querySelectorAll('button, a[href], input, textarea')]
      .map((control) => ({ control, box: control.getBoundingClientRect() }))
      .filter(({ control, box }) => box.width && (box.left + box.right) / 2 >= left && (box.left + box.right) / 2 <= right
        && !stack.value!.contains(control) && !control.closest(CLOSING_DRAWER))
    let highest = window.innerHeight
    for (let steps = climb ? 4 : 1; steps > 0; steps--) {
      const bottom = highest - inset()
      const under = docked.filter(({ control, box }) => {
        const y = (box.top + box.bottom) / 2
        return box.top < highest && y >= bottom - height && y <= bottom && isDocked(control)
      })
      if (!under.length) break
      highest = Math.min(...under.map(({ box }) => box.top))
    }
    dockedTop.value = window.innerHeight - highest
  }

  // A panel can open under a message that is already there, so it keeps looking until the last one goes.
  let looking: ReturnType<typeof setInterval> | undefined
  watch(showing, async (shown) => {
    clearInterval(looking)
    if (!shown) return
    looking = setInterval(findDocked, 250)
    await nextTick()
    findDocked()
  }, { immediate: true })
  onBeforeUnmount(() => clearInterval(looking))

  return dockedTop
}
