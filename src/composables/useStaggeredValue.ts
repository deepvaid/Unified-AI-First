import { nextTick, onBeforeUnmount, shallowRef, watch, type ShallowRef } from 'vue'
import { createStaggerQueue, type StaggerJob } from '@/utils/staggerQueue'

// One queue for the page: every card of a dashboard is in it after a change of date range.
const queue = createStaggerQueue({
  now: () => performance.now(),
  settle: () => nextTick(),
  pause: () => new Promise((resolve) => setTimeout(resolve, 0)),
})

/** 0 while any of the element is in the window, else how far above or below it is. */
function distanceFromWindow(element: HTMLElement | null): number {
  if (!element) return Number.MAX_SAFE_INTEGER
  const { top, bottom } = element.getBoundingClientRect()
  return top > window.innerHeight ? top - window.innerHeight : bottom < 0 ? -bottom : 0
}

/**
 * `source`'s value, taken up a moment after it changes: with every other component that uses this,
 * one at a time, the ones on screen first (src/utils/staggerQueue.ts).
 *
 * For a value many heavy components share. A dashboard's date range used to reach all 25 cards in
 * one update, and eight charts redrawing in it held the page for about a second. Now each card
 * takes the range in its own turn, so the page is never held for longer than one card.
 */
export function useStaggeredValue<T>(source: () => T, element: () => HTMLElement | null): Readonly<ShallowRef<T>> {
  const value = shallowRef(source()) as ShallowRef<T>
  const job: StaggerJob = { distance: 0, run: () => { value.value = source() } }

  watch(source, () => {
    // Nobody is looking at a hidden tab, and its timers run once a second: take the value at once.
    if (document.visibilityState === 'hidden') {
      queue.cancel(job)
      job.run()
      return
    }
    job.distance = distanceFromWindow(element())
    void queue.add(job)
  })
  onBeforeUnmount(() => queue.cancel(job))

  return value
}
