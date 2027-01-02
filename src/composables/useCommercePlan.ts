// The Commerce plan an account is on, for what a plan leaves out of a price list (src/b2b/whoFor.ts).
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { PLAN_NAMES, canChooseCustomers } from '@/b2b/whoFor'
import type { CommercePlan } from '@/b2b/whoFor'
import { usePlgStore } from '@/stores/usePlg'

/** A paid account that has not bought Commerce yet has it on its trial. */
export function commercePlanIn(accountId: string): CommercePlan {
  const { mode, tiers } = usePlgStore().stateFor(accountId)
  return (mode === 'paid' && tiers.commerce) || 'trial'
}
/** Price lists there may name customers. */
export const customersByNameIn = (accountId: string): boolean => canChooseCustomers(commercePlanIn(accountId))

export function useCommercePlan(accountId: MaybeRefOrGetter<string>) {
  const plan = computed(() => commercePlanIn(toValue(accountId)))
  return { plan, planName: computed(() => PLAN_NAMES[plan.value]), customersByName: computed(() => canChooseCustomers(plan.value)) }
}
