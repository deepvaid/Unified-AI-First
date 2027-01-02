import { onBeforeUnmount, ref, watch, type Ref, type ComputedRef } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRouter, type RouteLocationNormalized } from 'vue-router'
import { onMounted, onUnmounted } from 'vue'
import { opensAnotherRecord } from '@/router/pageKey'

/** Who waits for the answer to an open "Discard your changes?". */
let answered: Array<(left: boolean) => void> = []
let asking = 0
/** Discarded: a page and a dialog over it can both hold something, and one answer is for all of them. */
let leaving = false

/** The answer to the leave question on screen: true once the page is being left. False at once when none is open. */
export function leaveAnswer(): Promise<boolean> {
  return asking ? new Promise((resolve) => answered.push(resolve)) : Promise.resolve(false)
}

/**
 * Shared unsaved-changes leave guard for full-page builders.
 * Blocks vue-router navigation while dirty, also to another record or account on the same page; optionally warns on tab close.
 */
export function useDirtyLeaveGuard(
  isDirty: Ref<boolean> | ComputedRef<boolean>,
  options?: {
    title?: string
    message?: string
    confirmLabel?: string
    /** Also register window beforeunload when dirty (code editors, etc.). */
    beforeUnload?: boolean
    /** Asks at any change of address, also a tab or a filter of the same page: a form in a drawer closes with each. */
    anyChange?: boolean
  },
) {
  const confirmLeave = ref(false)
  const allowLeave = ref(false)
  const pendingTo = ref<string | null>(null)
  const router = useRouter()

  // Told as the question closes, before the page is left: what waits for it is ready when the next page asks.
  watch(confirmLeave, (open) => {
    asking += open ? 1 : -1
    if (open) return
    answered.forEach((tell) => tell(allowLeave.value))
    answered = []
  }, { flush: 'sync' })
  // Before, not after: by then the watcher above has stopped, and whoever waits would never be told.
  onBeforeUnmount(() => {
    if (confirmLeave.value) confirmLeave.value = false
  })

  const leaveTitle = options?.title ?? 'Discard unsaved changes?'
  const leaveMessage =
    options?.message ?? 'You have unsaved changes. Leaving now will discard them.'
  const leaveConfirmLabel = options?.confirmLabel ?? 'Discard changes'

  function guard(to: RouteLocationNormalized) {
    if (leaving || allowLeave.value || !isDirty.value) return true
    pendingTo.value = to.fullPath
    confirmLeave.value = true
    return false
  }
  onBeforeRouteLeave(guard)
  onBeforeRouteUpdate((to, from) => (!options?.anyChange && !opensAnotherRecord(to, from)) || guard(to))
  // Once: a page that stays on screen (it only changed its own address) asks again the next time.
  onUnmounted(router.afterEach(() => { leaving = allowLeave.value = false }))

  if (options?.beforeUnload) {
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (allowLeave.value || !isDirty.value) return
      e.preventDefault()
      e.returnValue = ''
    }
    onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
    onUnmounted(() => window.removeEventListener('beforeunload', onBeforeUnload))
  }

  function allowNextLeave() {
    allowLeave.value = true
  }

  function discardAndLeave() {
    allowLeave.value = true
    confirmLeave.value = false
    const target = pendingTo.value
    pendingTo.value = null
    if (!target) return
    leaving = true
    router.push(target)
  }

  return {
    confirmLeave,
    allowNextLeave,
    discardAndLeave,
    leaveTitle,
    leaveMessage,
    leaveConfirmLabel,
  }
}
