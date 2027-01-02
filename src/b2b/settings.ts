// Business accounts: what a store decides about them. Pure rules: no Vue, no Pinia,
// no `@/` imports, so `npm run test:b2b` runs them in Node.
//
// A store that switches business accounts on takes applications from businesses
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

/** The documents a store can ask a business to send with its application. */
export const TRADE_DOCUMENT_KINDS = [
  { value: 'resale-certificate', label: 'Resale or tax-exemption certificate' },
  { value: 'business-licence', label: 'Business licence' },
] as const
export type TradeDocumentKind = (typeof TRADE_DOCUMENT_KINDS)[number]['value']

/** Whether a store asks for a document: not at all, if the business has one, or always. */
export type DocumentAsk = 'off' | 'optional' | 'required'
export const DOCUMENT_ASK_OPTIONS: readonly { value: DocumentAsk; label: string }[] = [
  { value: 'off', label: 'Don’t ask' },
  { value: 'optional', label: 'Optional' },
  { value: 'required', label: 'Required' },
]

export function documentKindLabel(kind: TradeDocumentKind): string {
  return TRADE_DOCUMENT_KINDS.find((entry) => entry.value === kind)?.label ?? kind
}

/**
 * Who sees the store's prices and can order: every shopper, or only an approved trade
 * buyer who is signed in (a wholesale-only store). Everyone else still sees the catalogue.
 */
export type TradeAccess = 'everyone' | 'approved'
export const TRADE_ACCESS_OPTIONS: readonly { value: TradeAccess; label: string }[] = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'approved', label: 'Approved trade buyers only' },
]

export interface TradeSettings {
  /** The store takes business account applications. */
  enabled: boolean
  /** Who sees prices and can order (pricesShownTo). Stays in force when applications are switched off, for the buyers already approved. */
  access: TradeAccess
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
  /** Approved buyers see prices without the store's tax, where its prices have it in them (tax.ts). */
  withoutTax: boolean
  /** The documents the apply form asks for. */
  documents: Record<TradeDocumentKind, DocumentAsk>
  /** The working days the store usually takes to review an application: what an applicant is told. */
  reviewDays: number
}

/** A store until it switches business accounts on. */
export const DEFAULT_TRADE_SETTINGS: Readonly<TradeSettings> = {
  enabled: false,
  access: 'everyone',
  defaultGroup: WHOLESALE_GROUP,
  requiredFields: [],
  terms: { text: '', version: '' },
  notify: true,
  reapply: { when: 'now', days: 30 },
  minOrder: 0,
  bankTransfer: false,
  withoutTax: true,
  documents: { 'resale-certificate': 'off', 'business-licence': 'off' },
  reviewDays: 2,
}

/** A copy that shares nothing with the settings it came from. */
export function copySettings(settings: TradeSettings): TradeSettings {
  return { ...settings, requiredFields: [...settings.requiredFields], terms: { ...settings.terms }, reapply: { ...settings.reapply }, documents: { ...settings.documents } }
}

/** The document kinds a store asks for, in the order the form shows them. */
export function documentsAsked(settings: Pick<TradeSettings, 'documents'>): { kind: TradeDocumentKind; label: string; required: boolean }[] {
  return TRADE_DOCUMENT_KINDS
    .filter((entry) => settings.documents[entry.value] !== 'off')
    .map((entry) => ({ kind: entry.value, label: entry.label, required: settings.documents[entry.value] === 'required' }))
}

/** Settings as this browser may have saved them: from before `access`, `documents`, `reviewDays` or `withoutTax` existed, they have none. */
export type SavedTradeSettings = Omit<TradeSettings, 'access' | 'documents' | 'reviewDays' | 'withoutTax'>
  & { access?: TradeAccess; documents?: Record<TradeDocumentKind, DocumentAsk>; reviewDays?: number; withoutTax?: boolean }

const isDocumentAsk = (value: unknown): boolean => DOCUMENT_ASK_OPTIONS.some((option) => option.value === value)

/** Saved settings are only read back when they still look like settings (savedSettings then fills in what they lack). */
export function isTradeSettings(value: unknown): value is SavedTradeSettings {
  const s = value as Partial<TradeSettings> | null
  return !!s && typeof s === 'object' && typeof s.enabled === 'boolean' && typeof s.defaultGroup === 'string'
    && (s.access === undefined || TRADE_ACCESS_OPTIONS.some((option) => option.value === s.access))
    && Array.isArray(s.requiredFields) && s.requiredFields.every((field) => (OPTIONAL_TRADE_FIELDS as readonly string[]).includes(field))
    && typeof s.terms?.text === 'string' && typeof s.terms.version === 'string' && typeof s.notify === 'boolean'
    && REAPPLY_OPTIONS.some((option) => option.value === s.reapply?.when) && typeof s.reapply?.days === 'number'
    && typeof s.minOrder === 'number' && typeof s.bankTransfer === 'boolean'
    && (s.documents === undefined || (!!s.documents && TRADE_DOCUMENT_KINDS.every((entry) => isDocumentAsk(s.documents?.[entry.value]))))
    && (s.reviewDays === undefined || typeof s.reviewDays === 'number')
    && (s.withoutTax === undefined || typeof s.withoutTax === 'boolean')
}

/**
 * Saved settings as the store runs them: saved without `access`, prices are shown to
 * everyone, as they were then. Saved before a store could ask for documents, they
 * ask for what the store's seed (`seeded`) asks for.
 */
export function savedSettings(saved: SavedTradeSettings, seeded: Pick<TradeSettings, 'documents' | 'reviewDays'> = DEFAULT_TRADE_SETTINGS): TradeSettings {
  return copySettings({
    ...saved,
    access: saved.access ?? 'everyone',
    documents: saved.documents ?? seeded.documents,
    reviewDays: saved.reviewDays ?? seeded.reviewDays,
    withoutTax: saved.withoutTax ?? DEFAULT_TRADE_SETTINGS.withoutTax,
  })
}

/**
 * Whether a shopper sees the store's prices and can order: always while the store
 * shows them to everyone; only as an approved trade buyer, signed in, while it shows
 * them to approved buyers alone. Everyone else is asked to sign in or apply instead.
 */
export function pricesShownTo(settings: Pick<TradeSettings, 'access'>, approvedBuyer: boolean): boolean {
  return settings.access !== 'approved' || approvedBuyer
}
