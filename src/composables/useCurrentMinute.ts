import { onBeforeUnmount, ref } from 'vue'
import { isoMinute } from '@/stores/useMerchandising'

/** This minute ("2026-12-17T09:30"), kept current, so a schedule's status changes while its page is open. */
export function useCurrentMinute() {
  const now = ref(isoMinute())
  const timer = window.setInterval(() => { now.value = isoMinute() }, 10_000)
  onBeforeUnmount(() => window.clearInterval(timer))
  return now
}
