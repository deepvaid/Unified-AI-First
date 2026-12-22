import { parseLocalDateKey } from './localDate.ts'

const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

/**
 * Orders dates written for reading ("May 19, 2026 at 4:22 PM", "May 3, 2026") by when they are.
 * A table column that holds them passes this as its `sort`: sorted as text, April came before
 * February and "May 10" before "May 3".
 */
export function byDisplayDate(a: string, b: string): number {
  const time = (text: string): number => Date.parse(String(text ?? '').replace(' at ', ' ')) || 0
  return time(a) - time(b)
}

/** "Dec 8, 2026" for the day an order was placed or a contact was last active, or a dash for none. These are kept as plain days ("2026-12-08"), so they are the same day whatever the viewer's time zone. */
export function calendarDay(value?: string | null): string {
  return value ? DAY.format(parseLocalDateKey(value)) : '—'
}

/** "Jan 10, 2026" from "2026-01-10" or a full timestamp, the same day whatever the viewer's time zone. Anything else is shown as written. */
export function shortDate(value: string): string {
  const at = parseLocalDateKey(value)
  return Number.isNaN(at.getTime()) ? value : at.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
}
