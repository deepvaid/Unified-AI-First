// Companies and their buyers from a file: one row for each buyer, with the company's details on it. Pure rules: no Vue, no
// Pinia, no `@/` imports (`npm run test:b2b`).
//
// Nothing is guessed. A row that cannot be used says why, by field, so it can be fixed on the page or in the file; the
// other rows go in without it. A company's details are read from the first of its rows that has them, so a file need not
// repeat an address. Importing the same file twice adds nobody twice.

import { addressProblems, countryName } from '../storefront/addressRules.ts'
import { businessOf, emailKey, validEmail } from './accounts.ts'
import type { TradeBuyer } from './accounts.ts'
import { lettersAndDigits } from './applications.ts'
import type { TradeAddress } from './applications.ts'
import type { Company } from './companies.ts'
import { termsLabels } from './invoices.ts'
import type { PaymentTerms, TradeTerms } from './invoices.ts'

export const IMPORT_FIELDS = [
  { key: 'company', label: 'Company', required: true, also: ['company name', 'business', 'business name', 'trading name', 'account'] },
  { key: 'taxId', label: 'Tax ID', required: false, also: ['tax number', 'ein', 'abn', 'vat number', 'vat'] },
  { key: 'line1', label: 'Street address', required: true, also: ['address', 'address 1', 'street', 'address line 1'] },
  { key: 'city', label: 'City', required: true, also: ['suburb', 'town'] },
  { key: 'region', label: 'State', required: false, also: ['region', 'province', 'county'] },
  { key: 'postalCode', label: 'Postal code', required: true, also: ['zip', 'zip code', 'postcode', 'post code'] },
  { key: 'country', label: 'Country', required: false, also: [] },
  { key: 'group', label: 'Customer group', required: false, also: ['group', 'price group', 'user group'] },
  { key: 'terms', label: 'Payment terms', required: false, also: ['terms', 'account terms'] },
  { key: 'limit', label: 'Credit limit', required: false, also: ['credit', 'account limit'] },
  { key: 'name', label: 'Buyer', required: true, also: ['name', 'buyer name', 'contact', 'contact name', 'full name'] },
  { key: 'email', label: 'Email', required: true, also: ['buyer email', 'email address', 'e-mail', 'username'] },
  { key: 'admin', label: 'Company admin', required: false, also: ['admin', 'is admin', 'role'] },
] as const
export type ImportField = (typeof IMPORT_FIELDS)[number]['key']
export const fieldLabel = (key: ImportField): string => IMPORT_FIELDS.find((field) => field.key === key)!.label

/** Which column of the file each field is read from; -1 for none. */
export type ColumnMatch = Record<ImportField, number>
const plain = (text: string): string => text.toLowerCase().replace(/[_*:.-]+/g, ' ').replace(/\s+/g, ' ').trim()

/** The columns by their names, as shops write them: "Zip" is the postal code. A column is used once. */
export function matchColumns(headers: readonly string[]): ColumnMatch {
  const names = headers.map(plain)
  const used = new Set<number>()
  const match = {} as ColumnMatch
  for (const { key, label, also } of IMPORT_FIELDS) {
    // "ABN / EIN" is either of them.
    const at = names.findIndex((name, index) => !used.has(index) && [label, ...also].some((one) => name === plain(one) || name.split('/').some((part) => part.trim() === plain(one))))
    if (at >= 0) used.add(at)
    match[key] = at
  }
  return match
}
export const missingColumns = (match: ColumnMatch): ImportField[] => IMPORT_FIELDS.filter(({ key, required }) => required && match[key] < 0).map(({ key }) => key)

export interface ImportRow {
  /** Its row in the file, as a spreadsheet counts: the first after the heading is 2. */
  line: number
  values: Record<ImportField, string>
}
export function readRows(rows: readonly (readonly string[])[], match: ColumnMatch): ImportRow[] {
  return rows.map((cells, index) => ({
    line: index + 2,
    values: Object.fromEntries(IMPORT_FIELDS.map(({ key }) => [key, match[key] < 0 ? '' : (cells[match[key]] ?? '').trim()])) as Record<ImportField, string>,
  }))
}

export interface CheckedRow extends ImportRow {
  /** What is wrong, by field. Empty when it can go in. */
  problems: Partial<Record<ImportField, string>>
  /** It waits for another row of its company. */
  waitsFor?: string
  /** This buyer is there already: nothing to do. */
  there?: string
}
export interface ImportCompany {
  name: string
  /** The company the store has already: its details stay, and it gets the buyers. */
  existing?: Company
  taxId: string
  address: TradeAddress
  group: string
  terms: TradeTerms
  buyers: { line: number; name: string; email: string; admin: boolean }[]
}
export interface ImportPlan {
  companies: ImportCompany[]
  toFix: CheckedRow[]
  there: CheckedRow[]
}
export interface ImportStore {
  companies: readonly Company[]
  buyers: readonly TradeBuyer[]
  groups: readonly string[]
  defaultGroup: string
  /** The country of an address that names none. */
  country: string
}

const nameKey = (name: string): string => plain(name).replace(/\b(inc|llc|ltd|pty|co|corp)\b/g, '').replace(/\s+/g, ' ').trim()
const YES = ['yes', 'y', 'true', '1', 'admin', 'company admin', 'x']
const NO = ['', 'no', 'n', 'false', '0', 'buyer']
const readTerms = (text: string): PaymentTerms | undefined =>
  (!text ? 'none' : (Object.keys(termsLabels) as PaymentTerms[]).find((key) => lettersAndDigits(termsLabels[key]) === lettersAndDigits(text) || (key !== 'none' && lettersAndDigits(text) === key.slice(3))))
const readLimit = (text: string): number | null | undefined => {
  if (!text) return null
  const number = Number(text.replace(/[$€£,\s]/g, ''))
  return Number.isSafeInteger(number) && number >= 0 && Number.isSafeInteger(number * 100) ? number : undefined
}
const orList = (names: readonly string[]): string => (names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}` : names[0] ?? '')

/** What the file comes to in a store: the companies that can go in, and every row that cannot, with why. */
export function planImport(rows: readonly ImportRow[], store: ImportStore): ImportPlan {
  const byCompany = new Map<string, ImportRow[]>()
  const toFix: CheckedRow[] = []
  const there: CheckedRow[] = []
  for (const row of rows) {
    if (!row.values.company) toFix.push({ ...row, problems: { company: 'Enter the company’s name.' } })
    else byCompany.set(nameKey(row.values.company), [...(byCompany.get(nameKey(row.values.company)) ?? []), row])
  }

  const companies: ImportCompany[] = []
  for (const [key, mine] of byCompany) {
    /** The first row that says something about the company, and what it says. */
    const first = (field: ImportField): ImportRow => mine.find(({ values }) => values[field]) ?? mine[0]!
    const said = (field: ImportField): string => first(field).values[field]
    const taxId = said('taxId')
    const existing = store.companies.find((company) => !company.parentId && ((taxId && lettersAndDigits(company.taxId) === lettersAndDigits(taxId)) || nameKey(company.name) === key || nameKey(company.legalName) === key))

    const wrong = new Map<ImportRow, CheckedRow['problems']>()
    const flag = (row: ImportRow, field: ImportField, why: string) => wrong.set(row, { ...wrong.get(row), [field]: why })

    // The company itself: only its details matter here, and only when it is new.
    const home = first('line1')
    const address: TradeAddress = { line1: home.values.line1, city: home.values.city, region: home.values.region, postalCode: home.values.postalCode, country: countryName(home.values.country || store.country) }
    const group = store.groups.find((name) => plain(name) === plain(said('group'))) ?? (said('group') ? undefined : store.defaultGroup)
    const terms = readTerms(said('terms'))
    const limit = readLimit(said('limit'))
    if (!existing) {
      for (const [field, why] of Object.entries(addressProblems(address))) flag(home, field as ImportField, why)
      if (!group) flag(first('group'), 'group', `There is no group called “${said('group')}”. Choose ${orList(store.groups)}.`)
      if (!terms) flag(first('terms'), 'terms', `Choose ${orList(Object.values(termsLabels))}.`)
      if (limit === undefined) flag(first('limit'), 'limit', 'Use a whole number, such as 5000.')
      const other = mine.find(({ values }) => values.taxId && lettersAndDigits(values.taxId) !== lettersAndDigits(taxId))
      if (other) flag(other, 'taxId', `Row ${first('taxId').line} has another tax ID for this company.`)
    }
    const companyIsWrong = [...wrong.keys()]

    // Its buyers, one to a row.
    const seen = new Map<string, number>()
    let admin: ImportRow | undefined
    for (const row of mine) {
      const { name, email, admin: role } = row.values
      if (!name) flag(row, 'name', 'Enter the buyer’s name.')
      if (!validEmail(email)) flag(row, 'email', email ? 'This is not an email address.' : 'Enter the buyer’s email.')
      else if (seen.has(emailKey(email))) flag(row, 'email', `Row ${seen.get(emailKey(email))} has this buyer already.`)
      else seen.set(emailKey(email), row.line)
      if (YES.includes(plain(role))) {
        if (existing) flag(row, 'admin', `${existing.name} has its admin. Change that on its page.`)
        else if (admin) flag(row, 'admin', `Row ${admin.line} is the admin. A company has one.`)
        else admin = row
      } else if (!NO.includes(plain(role))) flag(row, 'admin', 'Write yes or no.')
    }

    const buyers: ImportCompany['buyers'] = []
    for (const row of mine) {
      const known = existing && store.buyers.find((buyer) => businessOf(buyer.company) === existing.id && emailKey(buyer.email) === emailKey(row.values.email))
      if (known) there.push({ ...row, problems: {}, there: `Buys for ${known.company.name} already.` })
      else if (wrong.has(row)) toFix.push({ ...row, problems: wrong.get(row)! })
      else if (companyIsWrong.length) toFix.push({ ...row, problems: {}, waitsFor: `Fix row ${companyIsWrong[0]!.line} first: it has the company’s details.` })
      else buyers.push({ line: row.line, name: row.values.name, email: emailKey(row.values.email), admin: row === admin })
    }
    if (!buyers.length || companyIsWrong.length) continue
    // Somebody has to manage it: the first buyer, when the file names nobody who can go in.
    if (!existing && !buyers.some((buyer) => buyer.admin)) buyers[0]!.admin = true
    companies.push({ name: existing?.name ?? mine[0]!.values.company, ...(existing && { existing }), taxId, address, group: group ?? '', terms: { paymentTerms: terms ?? 'none', creditLimit: limit ?? null }, buyers })
  }
  return { companies, toFix: toFix.sort((a, b) => a.line - b.line), there: there.sort((a, b) => a.line - b.line) }
}

/** Why a row did not go in, in one line: for the list and for the file somebody takes away to fix. */
export const whyNot = ({ problems, waitsFor }: CheckedRow): string =>
  waitsFor ?? Object.entries(problems).map(([field, why]) => `${fieldLabel(field as ImportField)}: ${why}`).join(' ')

/** How long an emailed link to sign in works. It works once. */
export const INVITE_DAYS = 7
