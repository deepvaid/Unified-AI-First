import type { InboxOrder } from '@/b2b/accounts'
import type { QuoteStatus } from '@/b2b/quotes'

/** Where a quote stands, as the store's team reads it. */
export const QUOTE_STATUS: Record<QuoteStatus | 'Expired', string> = { Requested: 'To answer', Sent: 'Sent', Ordered: 'Ordered', Expired: 'Expired', Declined: 'Declined' }

export const INBOX_STATUSES = ['To check', 'Draft order', 'Ordered', 'Set aside'] as const
/** How far an emailed order has got. A draft that was deleted leaves it to check again. */
export const inboxStatus = (one: InboxOrder, drafts: readonly { id: number }[]): (typeof INBOX_STATUSES)[number] =>
  (one.orderId ? 'Ordered' : one.setAside ? 'Set aside' : drafts.some(({ id }) => id === one.draftId) ? 'Draft order' : 'To check')
