// What Settings › API keys, HTTP Post URLs and DNS Setup keep for an account: its API keys, webhooks and domains.
// Pure: useAccountSetup keeps it in the browser, and node:test runs this (tests/settings/).

export interface ApiKey {
  id: string
  label: string
  environment: 'production' | 'test'
  /** All that is kept of the key. */
  last4: string
  created: string
  lastUsed: string | null
}

export interface Webhook {
  id: string
  label: string
  url: string
  events: string[]
}

export interface AccountDomain {
  domain: string
  verified: boolean
  isDefault?: boolean
}

export type DomainUse = 'sending' | 'tracking'

export interface AccountSetup {
  apiKeys: ApiKey[]
  webhooks: Webhook[]
  sending: AccountDomain[]
  tracking: AccountDomain[]
}

export const WEBHOOK_EVENTS = ['Contact Created', 'Contact Unsubscribed', 'Order Created', 'Order Completed', 'Fulfillment Updated']

export const startingSetup = (): AccountSetup => ({
  apiKeys: [
    { id: 'key-1', label: 'Production Key', environment: 'production', last4: '4xyz', created: '2024-01-15', lastUsed: '2026-03-07' },
    { id: 'key-2', label: 'Dev / Staging', environment: 'test', last4: '1abc', created: '2024-03-01', lastUsed: '2026-02-28' },
  ],
  webhooks: [
    { id: 'hook-1', label: 'Order Fulfilled Hook', url: 'https://api.scootervillage.com/webhooks/order', events: ['Order Completed', 'Fulfillment Updated'] },
    { id: 'hook-2', label: 'New Contact Hook', url: 'https://api.scootervillage.com/webhooks/contact', events: ['Contact Created'] },
  ],
  sending: [
    { domain: 'scootervillage.com', verified: true, isDefault: true },
    { domain: 'mail.scootervillage.io', verified: false },
  ],
  tracking: [
    { domain: 'track.scootervillage.com', verified: true, isDefault: true },
    { domain: 'click.scootervillage.io', verified: false },
  ],
})

/** An account someone signed up for starts with none of them. */
export const emptySetup = (): AccountSetup => ({ apiKeys: [], webhooks: [], sending: [], tracking: [] })

/** What such an account kept before 25 December 2026 has the sample rows in it: the ones nobody changed go. */
export function withoutSamples(setup: AccountSetup): AccountSetup {
  const samples = startingSetup()
  const own = <T>(rows: T[], sample: T[]): T[] => {
    const known = new Set(sample.map((row) => JSON.stringify(row)))
    return rows.filter((row) => !known.has(JSON.stringify(row)))
  }
  return {
    apiKeys: own(setup.apiKeys, samples.apiKeys),
    webhooks: own(setup.webhooks, samples.webhooks),
    sending: own(setup.sending, samples.sending),
    tracking: own(setup.tracking, samples.tracking),
  }
}

/** The whole key, worded so nobody takes it for a real secret. It is shown once; only its end is kept. */
export const keyText = (key: Pick<ApiKey, 'environment' | 'last4'>, hidden = false): string =>
  `sample-${key.environment === 'production' ? 'live' : 'test'}-key-${hidden ? '••••' : ''}${key.last4}`

/** What a request to the API needs beside the key, as the API keys page lists it. */
export const howToCall = (accountId: string): { label: string; value: string }[] => [
  { label: 'Account number', value: accountId },
  { label: 'API address', value: `https://api.maropost.com/accounts/${accountId}/` },
  { label: 'Header to send', value: 'Authorization: ApiKey <your key>' },
]

/** "https://Shop.example.com/" is what people paste for shop.example.com. */
export const cleanDomain = (typed: string): string => typed.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')

/** Why the domain cannot be added, or null. */
export function domainProblem(typed: string, there: AccountDomain[]): string | null {
  const domain = cleanDomain(typed)
  if (!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(domain)) return 'Enter a domain, for example mail.yourstore.com'
  return there.some((d) => d.domain === domain) ? `${domain} is already here` : null
}

export function webhookUrlProblem(typed: string): string | null {
  try {
    const url = new URL(typed.trim())
    if (url.protocol === 'https:' && url.hostname.includes('.')) return null
  } catch { /* not an address */ }
  return 'Enter a secure address, starting with https://'
}

export interface DnsRecord {
  name: string
  type: 'TXT' | 'CNAME'
  host: string
  value: string
}

/** The records the merchant adds where the domain is registered. */
export function dnsRecords(use: DomainUse, domain: string): DnsRecord[] {
  if (use === 'tracking') return [{ name: 'Tracking', type: 'CNAME', host: domain, value: 'links.example.com' }]
  return [
    { name: 'DKIM', type: 'CNAME', host: `mp1._domainkey.${domain}`, value: 'dkim.example.com' },
    { name: 'SPF', type: 'TXT', host: domain, value: 'v=spf1 include:spf.example.com ~all' },
    { name: 'DMARC', type: 'TXT', host: `_dmarc.${domain}`, value: 'v=DMARC1; p=none' },
  ]
}

// ── What the browser keeps ───────────────────────────────────────────────────

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const isText = (value: unknown): value is string => typeof value === 'string'
const allOf = (value: unknown, is: (one: unknown) => boolean): boolean => Array.isArray(value) && value.every(is)
const isDomainRow = (one: unknown): boolean => isObject(one) && isText(one.domain) && typeof one.verified === 'boolean'

function isAccountSetup(value: unknown): value is AccountSetup {
  return isObject(value)
    && allOf(value.apiKeys, (one) => isObject(one) && [one.id, one.label, one.last4, one.created].every(isText) && (one.environment === 'production' || one.environment === 'test') && (one.lastUsed === null || isText(one.lastUsed)))
    && allOf(value.webhooks, (one) => isObject(one) && [one.id, one.label, one.url].every(isText) && allOf(one.events, isText))
    && allOf(value.sending, isDomainRow)
    && allOf(value.tracking, isDomainRow)
}

/** Every account's setup, by account id. */
export const isAccountSetupBook = (value: unknown): value is Record<string, AccountSetup> => isObject(value) && Object.values(value).every(isAccountSetup)
