// Trade accounts: what a store decides about them. Pure rules: no Vue, no Pinia,
// no `@/` imports, so `npm run test:b2b` runs them in Node.
//
// A store that switches trade accounts on takes applications from businesses
// (applications.ts), gives an approved buyer a customer group, and a price list
// that targets that group gives the buyer their prices (pricing.ts).

/** The customer groups a price list can target (Products › Price lists) and an approval can give. */
export const CUSTOMER_GROUPS = ['VIP', 'Wholesale', 'Staff'] as const

/** The group a trade buyer gets unless the store picks another. */
export const WHOLESALE_GROUP = 'Wholesale'

/** The tag an approved buyer's contact carries. */
export const TRADE_CONTACT_TAG = 'Wholesale'

/** The tag an order carries when an approved trade buyer placed it. */
export const TRADE_ORDER_TAG = 'Wholesale'

/**
 * The application fields a store can insist on. Name, email, the business's legal
 * name and type, and its address are always asked for.
 */
export const OPTIONAL_TRADE_FIELDS = ['phone', 'tradingName', 'industry', 'website', 'taxId'] as const
export type OptionalTradeField = (typeof OPTIONAL_TRADE_FIELDS)[number]

/** When someone the store turned down may apply again. */
export type ReapplyWhen = 'now' | 'after-days' | 'staff'
export const REAPPLY_OPTIONS: readonly { value: ReapplyWhen; label: string }[] = [
  { value: 'now', label: 'Straight away' },
  { value: 'after-days', label: 'After a number of days' },
  { value: 'staff', label: 'Only when staff reopen the application' },
]

export interface TradeSettings {
  /** The store takes trade account applications. */
  enabled: boolean
  /** The customer group an approval gives unless the reviewer picks another. */
  defaultGroup: string
  /** The optional fields this store insists on. */
  requiredFields: OptionalTradeField[]
  /** What an applicant agrees to. The version is kept on each application with the time it was accepted. */
  terms: { text: string; version: string }
  /** A new application raises a notification in the admin. */
  notify: boolean
  /** `days` counts only for 'after-days'. */
  reapply: { when: ReapplyWhen; days: number }
  /** The least a trade order must come to before shipping, in whole units of the store's currency. 0: no minimum. */
  minOrder: number
  /** An approved buyer may pay by bank transfer at checkout. */
  bankTransfer: boolean
}

/** A store until it switches trade accounts on. */
export const DEFAULT_TRADE_SETTINGS: Readonly<TradeSettings> = {
  enabled: false,
  defaultGroup: WHOLESALE_GROUP,
  requiredFields: [],
  terms: { text: '', version: '' },
  notify: true,
  reapply: { when: 'now', days: 30 },
  minOrder: 0,
  bankTransfer: false,
}

/** A copy that shares nothing with the settings it came from. */
export function copySettings(settings: TradeSettings): TradeSettings {
  return { ...settings, requiredFields: [...settings.requiredFields], terms: { ...settings.terms }, reapply: { ...settings.reapply } }
}

/** Saved settings are only read back when they still look like settings. */
export function isTradeSettings(value: unknown): value is TradeSettings {
  const s = value as Partial<TradeSettings> | null
  return !!s && typeof s === 'object' && typeof s.enabled === 'boolean' && typeof s.defaultGroup === 'string'
    && Array.isArray(s.requiredFields) && s.requiredFields.every((field) => (OPTIONAL_TRADE_FIELDS as readonly string[]).includes(field))
    && typeof s.terms?.text === 'string' && typeof s.terms.version === 'string' && typeof s.notify === 'boolean'
    && REAPPLY_OPTIONS.some((option) => option.value === s.reapply?.when) && typeof s.reapply?.days === 'number'
    && typeof s.minOrder === 'number' && typeof s.bankTransfer === 'boolean'
}
