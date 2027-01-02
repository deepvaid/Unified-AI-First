import { computed } from 'vue'
import type { Figure } from '@/components/partners/PartnerFigures.vue'
import { dueOf, payoutMonths, sumOf } from '@/partners/earnings'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'

/** The next payout on Home: when it comes, or what holds it. It opens what is in it, or what to do. */
export function usePayoutFigure() {
  const portal = usePartnerPortal()
  return computed((): Figure => {
    const { payout, payoutHeld, statements, suspended } = portal
    const figure = { label: 'Next payout', icon: 'landmark' }
    if (!payout) return { ...figure, value: formatCurrency(0), subStat: 'Nothing to pay out yet' }
    // What is on its way arrives, whatever holds the next one.
    if ((suspended || payoutHeld) && payout.status !== 'In transit') {
      return {
        ...figure, period: 'On hold', value: formatCurrency(dueOf(statements, true)),
        ...(suspended ? { subStat: 'Until you are active again' } : { subStat: `${payoutHeld!.title} first`, to: payoutHeld!.to }),
      }
    }
    const months = payoutMonths(statements)
    const one = months.length === 1
    return {
      ...figure, period: calendarDay(payout.paidOn), value: formatCurrency(sumOf(months, 'total')), subStat: one ? `For ${payout.month.label}` : `For ${months.length} months`,
      to: one ? { name: 'PartnerEarnings', query: { open: payout.month.key } } : { name: 'PartnerEarnings' },
    }
  })
}
