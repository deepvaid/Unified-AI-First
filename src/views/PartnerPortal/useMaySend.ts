import { useToast } from '@/composables/useToast'
import { usePartnerPortal } from '@/stores/usePartnerPortal'

/** A form or a question can be open while the partner is suspended, so what is sent asks once more. It says why not, and what was typed stays. */
export function useMaySend() {
  const portal = usePartnerPortal()
  const toast = useToast()
  return (): boolean => {
    if (portal.locked) toast.warning(portal.sendNote)
    return !portal.locked
  }
}
