import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import type { ContractOrder } from '@/subscriptions/contracts'
import { useToast } from './useToast'

/** The message of each subscription's last refused charge, by subscription. Shared by the pages that charge one. */
const refused = new Map<string, string>()

/** The merchant's Charge now and Retry: says why nothing was charged, until the subscription is charged again. */
export function useRenewalCharge() {
  const subscriptions = useSubscriptionsStore()
  const toast = useToast()

  /** The renewal order it placed; null when nothing was charged, and the reason is on screen. */
  function charge(contractId: string): ContractOrder | null {
    toast.dismiss(refused.get(contractId) ?? '')
    refused.delete(contractId)
    const result = subscriptions.chargeNow(contractId, 'merchant')
    if (result.ok) return result.order
    refused.set(contractId, toast.error(result.message))
    return null
  }

  return { charge }
}
