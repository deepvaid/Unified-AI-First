// Sample data for the replica's screens: fictional, deterministic, never a UAT row. Pages build their
// rows from these, or from `src/business/` (the demo business), never from what the live account
// shows. Pure TS: no Vue.

/** Who is signed in, in the top bar and the dashboard greeting. */
export const SAMPLE_USER = { name: 'Alex Morgan', firstName: 'Alex', email: 'alex.morgan@example.com', initials: 'AM' } as const

const FIRST = ['Olivia', 'Liam', 'Ava', 'Noah', 'Mia', 'Ethan', 'Sofia', 'Lucas', 'Chloe', 'Mason', 'Zoe', 'Leo', 'Isla', 'Owen', 'Ruby', 'Jack', 'Nora', 'Eli', 'Maya', 'Finn']
const LAST = ['Bennett', 'Carter', 'Diaz', 'Ellis', 'Foster', 'Garcia', 'Hughes', 'Iyer', 'Jensen', 'Kim', 'Lopez', 'Murphy', 'Nguyen', 'Ortiz', 'Patel', 'Quinn', 'Reyes', 'Singh', 'Turner', 'Walsh']

export interface SamplePerson {
  id: number
  firstName: string
  lastName: string
  name: string
  email: string
  /** A 555-01xx number: reserved for fiction. */
  phone: string
}

/** The i-th sample person (0-based). Same i, same person, on every load. */
export function person(i: number): SamplePerson {
  const firstName = FIRST[i % FIRST.length]!
  const lastName = LAST[(i * 7 + 3) % LAST.length]!
  return {
    id: 100000 + i * 37,
    firstName,
    lastName,
    name: `${firstName} ${lastName}`,
    email: `${firstName}.${lastName}${i > 19 ? i : ''}@example.com`.toLowerCase(),
    phone: `+1 555 01${String(i % 100).padStart(2, '0')}`,
  }
}

export function people(count: number, from = 0): SamplePerson[] {
  return Array.from({ length: count }, (_, k) => person(from + k))
}

/** "today" for every screen, so the sample dates read the same on every load. */
export const SAMPLE_TODAY = new Date(2026, 11, 15, 9, 30)

/** A moment `daysAgo` days (and `minutes` minutes) before the sample today. */
export function ago(daysAgo: number, minutes = 0): Date {
  return new Date(SAMPLE_TODAY.getTime() - daysAgo * 86_400_000 - minutes * 60_000)
}

const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short' })
const pad = (n: number) => String(n).padStart(2, '0')

/** The live app's long date: "Dec 15, 2026 at 02:48 AM". */
export function liveDateTime(d: Date): string {
  const h = d.getHours() % 12 || 12
  return `${MONTH.format(d)} ${pad(d.getDate())}, ${d.getFullYear()} at ${pad(h)}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`
}

/** The live app's short date: "2026-12-15". */
export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** "$ 111.20", the live Commerce money format (a space after the sign). */
export function money(amount: number): string {
  return `$ ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
