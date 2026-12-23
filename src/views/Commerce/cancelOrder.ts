import type { Order } from '@/stores/useCommerce'
import { isUnpaid } from '@/b2b/invoices'
import type { Invoice } from '@/b2b/invoices'
import { leftToRefund } from '@/commerce/orderRules'
import { formatMoney } from '@/maropay/money'
import { formatMoneyParts } from '@/utils/formatMoneyParts'

/** What cancelling an order does to its money, for the dialog that asks: its page, the orders list and the ticket's Orders panel. */
export function cancelConsequences(order: Order, invoice?: Invoice): string[] {
  const left = leftToRefund(order)
  const paid = formatMoneyParts(left, order.currency).formatted
  const notes: string[] = []
  if (left > 0) notes.push(order.pos ? `The sale and its ${paid} payment are voided.` : `The ${paid} the customer paid is not refunded by cancelling. Refund it separately.`)
  if (invoice && isUnpaid(invoice)) notes.push(`Invoice ${invoice.number} for ${formatMoney(invoice.amount)} is voided, so the company no longer owes it.`)
  return notes
}
