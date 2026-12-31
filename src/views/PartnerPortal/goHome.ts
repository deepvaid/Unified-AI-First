import { NavigationFailureType, isNavigationFailure, useRouter } from 'vue-router'
import { leaveAnswer } from '@/composables/useDirtyLeaveGuard'
import { PORTAL_HOME } from '@/partners/menu'

/**
 * Home first, before another partner is opened: it may not have the page that is on screen. A page with unsaved changes
 * asks about them: false when the answer is to stay.
 */
export function useGoHome() {
  const router = useRouter()
  return async function goHome(): Promise<boolean> {
    const failure = await router.push(PORTAL_HOME)
    if (!failure || isNavigationFailure(failure, NavigationFailureType.duplicated)) return true
    if (!await leaveAnswer()) return false
    await new Promise<void>((left) => {
      const stop = router.afterEach(() => {
        stop()
        left()
      })
    })
    return true
  }
}
