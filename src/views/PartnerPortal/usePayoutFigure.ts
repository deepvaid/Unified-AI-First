import { computed } from 'vue'
import type { Figure } from '@/components/partners/PartnerFigures.vue'
import { sumOf } from '@/partners/earnings'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'

/** The next payout, on Home and on Earnings: when it comes, or what holds it. It opens what is in it, or what to add. */
export function usePayoutFigure() {
  const portal = usePartnerPortal()
  return computed((): Figure => {
    const { payout, payoutHeld: held } = portal
    // Months on hold go out together, once nothing is missing.
    const total = held ? sumOf(portal.statements.filter((one) => one.status === 'On hold'), 'total') : payout?.total ?? 0
    const figure = { label: 'Next payout', icon: 'landmark', value: formatCurrency(total) }
    if (!payout) return { ...figure, subStat: 'Nothing to pay out yet' }
    return held
      ? { ...figure, period: 'On hold', subStat: `${held.title} first`, to: held.to }
      : { ...figure, period: calendarDay(payout.paidOn), subStat: `For ${payout.month.label}`, to: { name: 'PartnerEarnings', query: { open: payout.month.key } } }
  })
}
