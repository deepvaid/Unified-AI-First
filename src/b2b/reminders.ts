// Emails that remind a company of an invoice: when they go out, to whom and what they say. Pure rules: no Vue, no Pinia,
// no `@/` imports (`npm run test:b2b`).

import { isUnpaid, shiftDay } from './invoices.ts'
import type { Invoice } from './invoices.ts'

export const MOST_REMINDERS = 3
/** Days from the due date: -3 is three days before, 0 the day itself, 7 a week after. */
export interface ReminderRules {
  on: boolean
  days: number[]
  to: 'buyer' | 'admin' | 'both'
  subject: string
  message: string
  /** Companies somebody here calls instead. */
  skip: string[]
}
export const REMINDER_TAGS = [
  { key: 'COMPANY', label: 'Company' }, { key: 'INVOICE', label: 'Invoice number' }, { key: 'AMOUNT', label: 'Amount owed' }, { key: 'DUE', label: 'Due date' }, { key: 'WHEN', label: '“is due in 3 days”' },
] as const
export const defaultReminders: ReminderRules = {
  on: false, days: [-3, 1, 7], to: 'buyer', skip: [],
  subject: 'Invoice {{INVOICE}} {{WHEN}}',
  message: 'Hello {{COMPANY}},\n\nInvoice {{INVOICE}} for {{AMOUNT}} {{WHEN}}. You can pay it online with the button below.\n\nIf you have paid it already, thank you: no need to do anything.',
}
export const reminderWhen = (days: number): string => (days === 0 ? 'On the due date' : `${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} ${days < 0 ? 'before' : 'after'} it is due`)
/** As the email says it. */
export const dueWords = (days: number): string => (days === 0 ? 'is due today' : days < 0 ? `is due in ${-days} ${days === -1 ? 'day' : 'days'}` : `was due ${days} ${days === 1 ? 'day' : 'days'} ago`)
export const filled = (text: string, facts: Record<(typeof REMINDER_TAGS)[number]['key'], string>): string => text.replace(/\{\{([A-Z]+)\}\}/g, (tag, key: string) => facts[key as keyof typeof facts] ?? tag)

export function reminderProblems({ days, subject, message }: Pick<ReminderRules, 'days' | 'subject' | 'message'>): Partial<Record<'days' | 'subject' | 'message', string>> {
  return {
    ...(!days.length ? { days: 'Add a day, or switch reminders off.' } : days.some((day) => !Number.isInteger(day) || Math.abs(day) > 90) ? { days: 'Use whole days, 90 at most.' } : new Set(days).size < days.length ? { days: 'Two of them are on the same day.' } : {}),
    ...(subject.trim() ? {} : { subject: 'Write a subject.' }), ...(message.trim() ? {} : { message: 'Write what it says.' }),
  }
}
export interface Reminder { invoice: Invoice; days: number; date: string }
/** The emails that go out from `today` on, for what is unpaid now, the next first. */
export const comingReminders = (invoices: readonly Invoice[], rules: ReminderRules, today: string): Reminder[] =>
  (rules.on ? invoices.filter((invoice) => isUnpaid(invoice) && !rules.skip.includes(invoice.companyId)) : [])
    .flatMap((invoice) => rules.days.map((days) => ({ invoice, days, date: shiftDay(invoice.due, days) })))
    .filter(({ date }) => date >= today).sort((a, b) => a.date.localeCompare(b.date) || a.invoice.number.localeCompare(b.invoice.number))
/** Those that have gone out for an invoice, were reminders on then. */
export const sentReminders = (invoice: Invoice, rules: ReminderRules, today: string): Reminder[] =>
  (rules.on && !rules.skip.includes(invoice.companyId) ? rules.days : []).map((days) => ({ invoice, days, date: shiftDay(invoice.due, days) }))
    .filter(({ date }) => date < today && date >= invoice.issued && (!invoice.receipt || date <= invoice.receipt.date)).sort((a, b) => b.date.localeCompare(a.date))
export const isReminders = (value: unknown): value is ReminderRules => {
  const r = value as Partial<ReminderRules> | null
  return !!r && typeof r.on === 'boolean' && Array.isArray(r.days) && r.days.length <= MOST_REMINDERS && r.days.every(Number.isInteger) && ['buyer', 'admin', 'both'].includes(r.to ?? '') && typeof r.subject === 'string' && typeof r.message === 'string' && Array.isArray(r.skip)
}
