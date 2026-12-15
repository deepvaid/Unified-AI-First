// Sample staff for Retail › Staff: 22 fictional people, 9 active; five rows have only an email.
import { people } from '../../../../kit/seed'

export interface StaffRow {
  id: number
  name: string
  email: string
  phone: string
  firstName: string
  lastName: string
  type: 'Full User' | 'POS Only User'
  lastLogin: string
  active: boolean
  hasTransactions: boolean
}

const LOGINS = ['about 12 hours ago', '4 days ago', '3 months ago', '2 days ago', 'about 1 month ago', '—']

export const staffRows: StaffRow[] = people(22, 4).map((p, i) => {
  const nameless = i < 5
  const active = i >= 5 && i < 14
  return {
    id: 700 + i,
    name: nameless ? '' : p.name,
    email: p.email,
    phone: i % 3 === 0 ? p.phone : '',
    firstName: p.firstName,
    lastName: p.lastName,
    type: i % 4 === 1 ? 'POS Only User' : 'Full User',
    lastLogin: nameless ? '—' : LOGINS[i % LOGINS.length]!,
    active,
    hasTransactions: active,
  }
})

export interface TimelineEntry {
  event: string
  date: string
  detail?: string
  pos?: boolean
}

export const timeline: TimelineEntry[] = [
  { event: 'Associate updated', date: 'Nov 25, 11:17 AM', detail: 'PIN:set -> set', pos: true },
  { event: 'Associate activated', date: 'Nov 13, 12:43 PM' },
  { event: 'Associate updated', date: 'Nov 13, 12:43 PM', detail: 'PIN:empty -> set', pos: true },
  { event: 'PIN released', date: 'Nov 13, 12:42 PM', detail: 'Reason: deactivated' },
  { event: 'Associate deactivated', date: 'Nov 13, 12:41 PM' },
  { event: 'Associate created', date: 'Oct 28, 03:35 AM' },
]
