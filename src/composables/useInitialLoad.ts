import { onMounted, ref } from 'vue'
import { isReturning } from '@/router/scroll'

/**
 * Simulated first-load flag for mock-data list views.
 *
 * Returns `loading` = `true`, flipping to `false` once `delay` ms after mount.
 * The app has no backend, so this mimics an initial fetch — matching the
 * existing simulated-async convention (e.g. `Analytics/LiveView`) — so the
 * `MpTableSkeleton` is actually seen on first paint. Only fires on mount;
 * client-side filtering/search reuse the loaded data (no re-load). A list come
 * back to with Back or Forward was loaded before: it is there at once, so the
 * page is long enough to return to where it was.
 *
 * When a real API is wired, replace the body with the fetch and drive
 * `loading` off its pending state.
 */
export function useInitialLoad(delay = 450) {
  const loading = ref(!isReturning())
  onMounted(() => {
    setTimeout(() => {
      loading.value = false
    }, delay)
  })
  return { loading }
}
