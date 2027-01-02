// A store's own fields on its companies, orders and quotes: a territory, a job number, a day it is needed by. Pure rules:
// no Vue, no Pinia, no `@/` imports (`npm run test:b2b`).

export const FIELD_PLACES = [
  { value: 'company', title: 'Companies', hint: 'On a company’s page, and in the application form when the buyer fills it in.' },
  { value: 'order', title: 'Orders', hint: 'At checkout, in an order staff place, and on the order.' },
  { value: 'quote', title: 'Quotes', hint: 'When a buyer asks for a quote, and on the quote.' },
] as const
export type FieldPlace = (typeof FIELD_PLACES)[number]['value']
export const FIELD_TYPES = [
  { value: 'text', title: 'Text' }, { value: 'number', title: 'Number' }, { value: 'date', title: 'Date' }, { value: 'choice', title: 'One of a list' }, { value: 'yesno', title: 'Yes or no' },
] as const
export type FieldType = (typeof FIELD_TYPES)[number]['value']
export interface OwnField {
  id: string
  label: string
  on: FieldPlace
  type: FieldType
  /** What can be chosen, for 'choice'. */
  options: string[]
  /** The buyer fills it in and sees it. Else only the store's team does. */
  buyer: boolean
  required: boolean
}
/** What an order keeps of them: the words as they were, so that a renamed field does not change an old order. */
export interface OwnValue { label: string; value: string; buyer: boolean }

export const fieldsOn = (fields: readonly OwnField[], on: FieldPlace, buyerOnly = false): OwnField[] => fields.filter((field) => field.on === on && (!buyerOnly || field.buyer))
export function fieldProblem({ type, required, options }: OwnField, value: string): string {
  const text = value.trim()
  if (!text) return required ? (type === 'choice' ? 'Choose one.' : 'Fill this in.') : ''
  if (type === 'number' && !Number.isFinite(Number(text))) return 'Enter a number.'
  if (type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(text)) return 'Choose a day.'
  return type === 'choice' && !options.includes(text) ? 'Choose one of the list.' : ''
}
export const fieldProblems = (fields: readonly OwnField[], values: Record<string, string>): Record<string, string> =>
  Object.fromEntries(fields.flatMap((field) => { const why = fieldProblem(field, values[field.id] ?? ''); return why ? [[field.id, why]] : [] }))
export const ownText = ({ type }: Pick<OwnField, 'type'>, value: string): string =>
  (type === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : value)
export const keptValues = (fields: readonly OwnField[], values: Record<string, string>): OwnValue[] =>
  fields.flatMap((field) => { const value = (values[field.id] ?? '').trim(); return value ? [{ label: field.label, value: ownText(field, value), buyer: field.buyer }] : [] })
/** What is wrong with a field somebody makes. */
export function ownFieldProblems(field: Pick<OwnField, 'id' | 'label' | 'on' | 'type' | 'options'>, fields: readonly OwnField[]): Partial<Record<'label' | 'options', string>> {
  const label = field.label.trim().toLowerCase()
  const taken = fields.some((one) => one.id !== field.id && one.on === field.on && one.label.toLowerCase() === label)
  return {
    ...(!label ? { label: 'Give it a name.' } : taken ? { label: 'There is a field with this name already.' } : {}),
    ...(field.type === 'choice' && field.options.length < 2 ? { options: 'Add two or more to choose from.' } : {}),
  }
}
export const isOwnFields = (value: unknown): value is OwnField[] => Array.isArray(value) && value.every((one: Partial<OwnField> | null) => !!one && typeof one.id === 'string' && typeof one.label === 'string'
  && FIELD_PLACES.some(({ value: on }) => on === one.on) && FIELD_TYPES.some(({ value: type }) => type === one.type) && Array.isArray(one.options) && typeof one.buyer === 'boolean' && typeof one.required === 'boolean')
