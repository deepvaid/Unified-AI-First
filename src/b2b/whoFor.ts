// Who something in a store is for: a price list now, and the products a company sees next, so both are chosen in the same
// way. Everyone, or only people somebody chose: one contact list, tag or customer group, and customers by name. Whoever
// fits either one is in. Pure rules: no Vue, no Pinia, no `@/` imports (`npm run test:b2b`).

/** A customer chosen by name. The email is who they are to a store; the name stays readable after the contact is gone. */
export interface ChosenCustomer {
  /** The contact's ID. */
  id: number
  name: string
  email: string
  company?: string
}

/** A company chosen by name, with its locations. What it gets is the company's: it does not follow a buyer into their other companies. */
export interface ChosenCompany { id: string; name: string }

/** What the page asks: everyone has to be picked, so that leaving the rest empty never means it. */
export interface WhoFor {
  everyone: boolean
  attribute: string
  operator: string
  /** The contact list, tag or group; '' for none. */
  value: string
  companies: ChosenCompany[]
  customers: ChosenCustomer[]
}

/** The same as a price list keeps it: with nobody named, it is everyone's. */
export interface KeptAudience {
  audienceAttribute: string
  audienceOperator: string
  audienceValue: string
  companies?: ChosenCompany[]
  customers?: ChosenCustomer[]
}

export const isForEveryone = (kept: KeptAudience): boolean => !kept.audienceValue && !kept.companies?.length && !kept.customers?.length

export const whoForOf = (kept: KeptAudience): WhoFor => ({
  everyone: isForEveryone(kept), attribute: kept.audienceAttribute, operator: kept.audienceOperator, value: kept.audienceValue, companies: [...(kept.companies ?? [])], customers: [...(kept.customers ?? [])],
})
/** Everyone leaves nobody named. */
export const keptAudience = (who: WhoFor): Required<KeptAudience> => ({
  audienceAttribute: who.attribute, audienceOperator: who.operator, audienceValue: who.everyone ? '' : who.value.trim(), companies: who.everyone ? [] : [...who.companies], customers: who.everyone ? [] : [...who.customers],
})
/** A new one starts with people to choose: never with everyone. */
export const blankWhoFor = (): WhoFor => ({ everyone: false, attribute: 'Contact Lists', operator: 'Equal', value: '', companies: [], customers: [] })

export const NOBODY_CHOSEN = 'Choose a contact list, a company or a customer. If these prices are for every shopper, pick “Everyone”.'
/** What is missing before it can be kept, as a draft too: kept with nobody, it would be everyone's. */
export const whoForProblem = (who: WhoFor): string => (!who.everyone && !who.value.trim() && !who.companies.length && !who.customers.length ? NOBODY_CHOSEN : '')

/* ── Customers by name ── */

const keyOf = (email: string): string => email.trim().toLowerCase()
export const sameCustomer = (a: { email: string }, b: { email: string }): boolean => keyOf(a.email) === keyOf(b.email)
export const isChosen = (customers: readonly ChosenCustomer[], email: string | null | undefined): boolean => !!email && customers.some((one) => keyOf(one.email) === keyOf(email))

/** The ones chosen last come first. Somebody who is on the list already stays once. */
export function addCustomers(customers: readonly ChosenCustomer[], more: readonly ChosenCustomer[]): ChosenCustomer[] {
  const fresh = more.filter((one, index) => !isChosen(customers, one.email) && more.findIndex((other) => sameCustomer(one, other)) === index)
  return fresh.length ? [...fresh, ...customers] : [...customers]
}
export function removeCustomers(customers: readonly ChosenCustomer[], emails: readonly string[]): ChosenCustomer[] {
  const gone = new Set(emails.map(keyOf))
  return customers.filter((one) => !gone.has(keyOf(one.email)))
}

interface Person { id: number; firstName: string; lastName: string; email: string; company: string | null; orders: number }
export const asCustomer = ({ id, firstName, lastName, email, company }: Omit<Person, 'orders'>): ChosenCustomer => ({ id, name: `${firstName} ${lastName}`.trim() || email, email, ...(company && { company }) })

/** Customers by name, email or company, each word anywhere; with nothing typed, those who ordered most. At most `limit`, and how many there are. */
export function findCustomers(people: readonly Person[], text: string, limit = 50): { found: ChosenCustomer[]; total: number } {
  const words = text.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) {
    const buyers = people.filter((one) => one.orders > 0).sort((a, b) => b.orders - a.orders || a.id - b.id)
    return { found: buyers.slice(0, limit).map(asCustomer), total: buyers.length }
  }
  const fits = people.filter((one) => {
    const all = `${one.firstName} ${one.lastName} ${one.email} ${one.company ?? ''}`.toLowerCase()
    return words.every((word) => all.includes(word))
  })
  return { found: fits.slice(0, limit).map(asCustomer), total: fits.length }
}

export interface PastedEmails {
  added: ChosenCustomer[]
  /** On the list before. */
  already: string[]
  /** No customer has this address. */
  unknown: string[]
}
/** Emails out of a spreadsheet column or a message: one to a line, or with commas, semicolons or spaces between. Each is told apart, so nobody wonders who is missing. */
export function readEmails(text: string, people: readonly Person[], customers: readonly ChosenCustomer[]): PastedEmails {
  const typed = [...new Set(text.split(/[\s,;<>"]+/).map(keyOf).filter((one) => one.includes('@')))]
  const wanted = new Set(typed)
  const byEmail = new Map(people.filter((one) => wanted.has(keyOf(one.email))).map((one) => [keyOf(one.email), one]))
  const result: PastedEmails = { added: [], already: [], unknown: [] }
  for (const email of typed) {
    const person = byEmail.get(email)
    if (isChosen(customers, email)) result.already.push(email)
    else if (person) result.added.push(asCustomer(person))
    else result.unknown.push(email)
  }
  return result
}

/* ── By plan ── */

export type CommercePlan = 'trial' | 'build' | 'essential' | 'professional' | 'enterprise'
export const PLAN_NAMES: Record<CommercePlan, string> = { trial: 'the free trial', build: 'Build', essential: 'Essential', professional: 'Professional', enterprise: 'Enterprise' }
/** Choosing customers by name comes with Professional and Enterprise. */
export const canChooseCustomers = (plan: CommercePlan): boolean => plan === 'professional' || plan === 'enterprise'

/** After a move to a lower plan: customers are still named, and get nothing by it. With nobody else named, the list is for no one: never for everyone. */
export type WaitingOnPlan = 'no' | 'customers' | 'all'
export const waitingOnPlan = (kept: KeptAudience, allowed: boolean): WaitingOnPlan => (allowed || !kept.customers?.length ? 'no' : kept.audienceValue || kept.companies?.length ? 'customers' : 'all')

/* ── In words ── */

export const countText = (count: number): string => `${count.toLocaleString('en-US')} ${count === 1 ? 'customer' : 'customers'}`
const RULE_NAMES: Record<string, [is: string, not: string]> = { 'Contact Lists': ['contact list', 'anyone not on the list'], 'Contact Tags': ['tag', 'anyone without the tag'], 'Customer Group': ['group', 'anyone not in the group'] }
/** As it reads inside a sentence: "everyone, guests too", "contact list Business accounts, or 3 customers". */
export function whoForPhrase(kept: KeptAudience): string {
  if (isForEveryone(kept)) return 'everyone, guests too'
  const { audienceAttribute: attribute, audienceOperator: operator, audienceValue: value, companies = [], customers = [] } = kept
  const rule = value && `${(RULE_NAMES[attribute] ?? [attribute.toLowerCase(), `not ${attribute.toLowerCase()}`])[operator === 'Equal' ? 0 : 1]} ${value}`
  const people = customers.length && (customers.length === 1 ? customers[0]!.name : countText(customers.length))
  const firms = companies.length && (companies.length === 1 ? companies[0]!.name : `${companies.length} companies`)
  return [rule, firms, people].filter(Boolean).join(', or ')
}
/** The same, on its own. */
export function whoForText(kept: KeptAudience): string {
  const text = whoForPhrase(kept)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Whether somebody buying for a company is buying for one of those chosen: the company itself, or a location of it. */
export const isForCompany = (companies: readonly ChosenCompany[] | undefined, buyingFor: readonly string[] | undefined): boolean => !!companies?.some(({ id }) => buyingFor?.includes(id))
/** A company as it is matched: itself, and the business it is a location of. */
export const companyKeys = (company: { id: string; parentId?: string } | null | undefined): string[] => (company ? [company.id, ...(company.parentId ? [company.parentId] : [])] : [])
export const areCompanies = (value: unknown): value is ChosenCompany[] => Array.isArray(value) && value.every((one: Partial<ChosenCompany> | null) => !!one && typeof one.id === 'string' && typeof one.name === 'string')

export const areCustomers = (value: unknown): value is ChosenCustomer[] =>
  Array.isArray(value) && value.every((one: Partial<ChosenCustomer> | null) => !!one && typeof one.id === 'number' && typeof one.name === 'string' && typeof one.email === 'string' && (one.company === undefined || typeof one.company === 'string'))
