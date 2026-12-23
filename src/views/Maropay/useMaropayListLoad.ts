import { onMounted, ref } from 'vue'
import { isReturning } from '@/router/scroll'
import { useMaropayStore } from '@/stores/useMaropay'
import type { MaropayError } from '@/maropay/model'

/**
 * First load for the Maropay lists: useInitialLoad's simulated fetch plus a
 * failure path. The reviewer's "Next request times out" switch makes one load
 * fail, so the error state and its retry can be reviewed. A list come back to
 * with Back or Forward is there at once, as in useInitialLoad.
 */
export function useMaropayListLoad(delay = 450) {
  const maropay = useMaropayStore()
  const loading = ref(!isReturning())
  const error = ref<MaropayError | null>(null)

  function finish(): void {
    error.value = maropay.loadRecords()
    loading.value = false
  }

  function load(): void {
    loading.value = true
    error.value = null
    window.setTimeout(finish, delay)
  }

  onMounted(() => (isReturning() ? finish() : load()))
  return { loading, error, retry: load }
}
