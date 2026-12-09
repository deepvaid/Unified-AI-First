// Sales for the profit stories: a small business with a web store, a marketplace and two stores, so a
// story shows every kind of line without the app's stores behind it.
import { adSpendBetween } from '@/business/profile'
import { SAMPLE_OPERATING, SAMPLE_TAX_RATE, emptyInputs, type ProfitInputs } from '@/profit/inputs'
import { buildStatement, splitSales, type SaleFact, type SplitBy, type Statement } from '@/profit/statement'

let nextId = 1
function sales(count: number, fact: Omit<SaleFact, 'id'>): SaleFact[] {
  return Array.from({ length: count }, () => ({ ...fact, id: nextId++ }))
}

const scooter = { label: 'Boltline Glide 350 Electric Scooter', revenue: 449, cost: 314 }
const helmet = { label: 'Halocap Urban Helmet - Matte Black', revenue: 64.99, cost: 33.8 }
const lock = { label: 'Village Heavy-Duty Folding Lock', revenue: 54.99, cost: null }
const tee = { label: 'Classic crew tee — Black', revenue: 39, cost: 12 }

const web = { channel: 'Online Store', kind: 'web', location: null, counts: true, tax: 0, shipped: true, paidSource: null } as const
const amazon = { channel: 'Amazon', kind: 'marketplace', location: null, counts: true, tax: 0, payment: 'marketplace', shipped: true, paidSource: null } as const
const store = { channel: 'POS', kind: 'store', counts: true, shipped: false, paidSource: null } as const

export const STORY_SALES: SaleFact[] = [
  ...sales(120, { ...web, booked: 449, lines: [scooter], payment: 'card' }),
  ...sales(60, { ...web, booked: 449, lines: [scooter], payment: 'card', paidSource: 'Paid search' }),
  ...sales(220, { ...web, booked: 119.98, lines: [helmet, lock], payment: 'paypal' }),
  ...sales(40, { ...web, booked: 64.99, lines: [helmet], payment: 'card', paidSource: 'Social' }),
  ...sales(12, { ...web, booked: 449, lines: [], payment: 'card', counts: false }),
  ...sales(70, { ...amazon, booked: 449, lines: [scooter] }),
  ...sales(90, { ...amazon, booked: 54.99, lines: [lock], paidSource: 'Paid search' }),
  ...sales(260, { ...store, location: 'SoHo Flagship', booked: 85.8, tax: 7.8, lines: [tee, tee], payment: 'card' }),
  ...sales(140, { ...store, location: 'Bondi Junction', booked: 42.9, tax: 3.9, lines: [tee], payment: 'none' }),
]

export const NOTHING_GIVEN: ProfitInputs = emptyInputs()
export const ALL_GIVEN: ProfitInputs = { ...emptyInputs(), operating: SAMPLE_OPERATING, taxRatePct: SAMPLE_TAX_RATE }
export const FROM_ACCOUNTING: ProfitInputs = { ...ALL_GIVEN, accounting: 'xero' }

export const STORY_PERIOD = 'Nov 9 – Dec 8, 2026'

export const wholeStatement = (inputs: ProfitInputs = NOTHING_GIVEN): Statement =>
  buildStatement(STORY_SALES, STORY_SALES, inputs, { whole: true, adSpend: adSpendBetween(0, 30) })

export const groupStatements = (by: SplitBy): Array<{ label: string; statement: Statement }> =>
  splitSales(STORY_SALES, by).map((group) => ({
    label: group.label,
    statement: buildStatement(group.facts, STORY_SALES, NOTHING_GIVEN, { whole: false, adSpend: adSpendBetween(0, 30) }),
  }))
