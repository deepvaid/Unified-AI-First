// The card typed on Billing. Only its last four digits and expiry are kept.
import type { PlgCard } from '../stores/usePlg.ts'

const digits = (text: string): string => text.replace(/\D/g, '')

/** What is wrong with each field, or null. */
export function cardProblems(number: string, expiry: string, now = new Date()): { number: string | null; expiry: string | null } {
  const [, month, year] = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/.exec(expiry.trim()) ?? []
  const typed = digits(number).length
  return {
    number: typed >= 13 && typed <= 19 ? null : 'Enter the full card number',
    // Good until the last day of its month.
    expiry: !month ? 'Enter the expiry as MM/YY' : new Date(2000 + Number(year), Number(month), 1) > now ? null : 'This card has expired',
  }
}

export const cardFrom = (number: string, expiry: string): PlgCard => ({ last4: digits(number).slice(-4), expiry: expiry.trim().replace(/\s/g, '') })
