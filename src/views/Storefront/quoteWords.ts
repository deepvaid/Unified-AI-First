import { quoteStanding } from '@/b2b/quotes'
import type { Quote } from '@/b2b/quotes'

/** Where a quote stands, as its buyer reads it: who it waits for. */
export const quoteSays = (quote: Quote, today: string): string => ({
  Requested: 'Waiting for our price', Sent: 'Ready for you', Ordered: 'Ordered', Expired: 'Expired', Declined: quote.closedBy === 'store' ? 'We could not quote this' : 'You declined',
})[quoteStanding(quote, today)]
