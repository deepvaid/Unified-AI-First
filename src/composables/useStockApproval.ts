import { computed } from 'vue'
import { useRbacStore } from '@/stores/useRbac'
import { anyOf } from '@/commerce/stockAdjustment'

const APPROVE = 'commerce.inventory.manage'

/** Whether whoever is signed in changes stock at once, and who can approve what everyone else counts or takes off. */
export function useStockApproval() {
  const rbac = useRbacStore()
  const actor = computed(() => rbac.currentUser?.name ?? 'Merchant')
  const mayApprove = computed(() => rbac.effectivePermissions(rbac.currentUserId).has(APPROVE))
  const approvers = computed(() => rbac.users.filter(user => user.status === 'active' && rbac.effectivePermissions(user.id).has(APPROVE)).map(user => user.name))
  const whoApproves = computed(() => anyOf(approvers.value))
  return { actor, mayApprove, approvers, whoApproves }
}
