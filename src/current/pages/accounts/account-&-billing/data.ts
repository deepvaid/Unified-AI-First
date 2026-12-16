// Account & Billing's sample data (docs/current-app/specs/account-billing.md): the account's four
// cloud subscriptions, its usage figures, the Overview's help and quick-action rows and the company's
// details. Fictional: the plans, dates and figures are invented, the company is the demo business.
// Live's own formatting is kept where it differs between figures (separators on contacts, none on
// email). Pure TS.
import { BUSINESS } from '@/business/profile'

export interface CloudSubscription {
  name: string
  /** As the Usage tab's radios print it, lowercase. */
  key: string
  plan: string
  icon: string
  start: Date
  next: Date
}

export const SUBSCRIPTIONS: CloudSubscription[] = [
  { name: 'Marketing Cloud', key: 'marketing', plan: 'Enterprise', icon: 'send', start: new Date(2026, 2, 4), next: new Date(2027, 0, 4) },
  { name: 'Commerce Cloud', key: 'commerce', plan: 'Professional', icon: 'shopping-cart', start: new Date(2026, 0, 12), next: new Date(2027, 0, 12) },
  { name: 'Service Cloud', key: 'service', plan: 'Essential', icon: 'message-circle', start: new Date(2026, 5, 18), next: new Date(2026, 11, 18) },
  { name: 'Retail Cloud', key: 'retail', plan: 'Professional', icon: 'store', start: new Date(2026, 8, 1), next: new Date(2027, 0, 1) },
]

const SHORT_DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
/** Live's subscription date: "Mar 4, 2026". */
export const shortDate = (d: Date) => SHORT_DATE.format(d)

/** The Usage tab's Plan Usage radios: the clouds live lists there, "<cloud> <plan>". */
export const PLAN_USAGE = SUBSCRIPTIONS.filter((s) => s.key === 'marketing' || s.key === 'service').map((s) => ({
  value: s.key,
  label: `${s.key} ${s.plan}`,
}))

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)

// ── Usage ───────────────────────────────────────────────────────────────────
export const CONTACT_LIMIT = 1_000_000
export const CONTACTS_USED = BUSINESS.contacts
export const EMAIL_LIMIT = 10_000_000
export const EMAILS_USED = 1_284_560
export const TICKET_LIMIT = 6000
export const TICKETS_USED = 412

/** SMS this month, a day at a time: sent and received. */
export const SMS_DAYS = Array.from({ length: 15 }, (_, i) => `Dec ${i + 1}`)
const SMS_SENT = [120, 98, 143, 430, 132, 88, 76, 151, 129, 117, 162, 140, 95, 101, 120]
const SMS_RECEIVED = [12, 9, 15, 40, 14, 10, 8, 17, 13, 12, 18, 15, 11, 10, 12]
export const SMS_TOTAL = sum(SMS_SENT) + sum(SMS_RECEIVED)

const thousands = (n: number) => n.toLocaleString('en-US')
/** A share of a limit as live's gauge prints it: "<1%" below one percent. */
export const usageShare = (used: number, limit: number) => {
  const pct = (used / limit) * 100
  return { pct, text: pct > 0 && pct < 1 ? '<1%' : `${Math.round(pct)}%` }
}

/** The Overview's four meters, figures as live writes them; SMS has no limit and shows red. */
export const METERS = [
  { label: 'Marketing Contacts', icon: 'users', value: `${thousands(CONTACTS_USED)}/${thousands(CONTACT_LIMIT)}`, pct: (CONTACTS_USED / CONTACT_LIMIT) * 100, over: false },
  { label: 'Email', icon: 'mail', value: `${EMAILS_USED}/${EMAIL_LIMIT}`, pct: (EMAILS_USED / EMAIL_LIMIT) * 100, over: false },
  { label: 'SMS', icon: 'message-square', value: `${SMS_TOTAL}`, pct: 100, over: true },
  { label: 'Ticket', icon: 'ticket', value: `${TICKETS_USED}/${TICKET_LIMIT}`, pct: (TICKETS_USED / TICKET_LIMIT) * 100, over: false },
]

export const CONTACTS_USAGE = {
  used: thousands(CONTACTS_USED),
  remaining: thousands(CONTACT_LIMIT - CONTACTS_USED),
  gauge: { kind: 'gauge' as const, arc: 'three-quarter' as const, pct: usageShare(CONTACTS_USED, CONTACT_LIMIT).pct, centerValue: usageShare(CONTACTS_USED, CONTACT_LIMIT).text, centerCaption: 'Usage' },
}

/** Usage over time: contacts at the end of each of the last three months, all within the limit. */
export const CONTACTS_HISTORY = {
  kind: 'series' as const,
  unit: 'count' as const,
  labels: ['Oct', 'Nov', 'Dec'],
  series: [
    { name: 'Within Limit', data: [51_200, 52_600, CONTACTS_USED] },
    { name: 'Over Limit', data: [0, 0, 0] },
  ],
}

export const EMAIL_USAGE = {
  line: `${EMAILS_USED} of ${EMAIL_LIMIT} emails`,
  gauge: { kind: 'gauge' as const, arc: 'three-quarter' as const, pct: usageShare(EMAILS_USED, EMAIL_LIMIT).pct, centerValue: usageShare(EMAILS_USED, EMAIL_LIMIT).text, centerCaption: 'Usage' },
}

export const SMS_USAGE = {
  line: `${SMS_TOTAL} SMS messages sent & received`,
  chart: {
    kind: 'series' as const,
    unit: 'count' as const,
    labels: SMS_DAYS,
    series: [
      { name: 'Sent', data: SMS_SENT },
      { name: 'Received', data: SMS_RECEIVED },
    ],
  },
}

export const METRIC_PERIODS: string[] = ['Monthly', 'Yearly']

// ── Overview rows ───────────────────────────────────────────────────────────
// Copy as live shows it, subtitles that do not match their titles included. Live's billing
// addresses are written with example.com here.
export const HELP_ROWS = [
  { title: 'Technical Support', subtitle: 'Facing platform issues', action: 'Raise a Ticket', icon: 'mail' },
  { title: 'Billing Enquiry', subtitle: 'Questions about invoices?', action: 'Email Billing team', icon: 'file-text' },
  { title: 'Success Manager', subtitle: 'Plan changes or strategy', action: 'Contact Sales Specialist', icon: 'handshake' },
]

export const QUICK_ACTIONS = [
  { title: 'Manage Company Details', subtitle: 'Facing platform issues', action: 'Edit Profile', icon: 'briefcase' },
  { title: 'Knowledge Base', subtitle: 'Browse guides and FAQs', action: 'Visit knowledge base', icon: 'book-open' },
  { title: 'Update Payment', subtitle: 'Need to change your card info?', action: 'Billing@example.com', icon: 'credit-card' },
  { title: 'View Invoice', subtitle: 'Plan and strategy', action: 'Billing@example.com', icon: 'receipt' },
  { title: 'Billing Details', subtitle: 'Questions about payments', action: 'Billing@example.com', icon: 'list' },
  { title: 'Edit Subscription', subtitle: 'Need a change?', action: 'Subscription@example.com', icon: 'id-card' },
]

// ── Company Information ─────────────────────────────────────────────────────
export const COMPANY = {
  accountName: BUSINESS.name,
  clientName: BUSINESS.name,
  website: 'https://www.scootervillage.example',
}

// Live's option lists were not opened; these are sample lists.
export const INDUSTRIES: string[] = [
  'Apparel & Accessories', 'Automotive', 'Consumer Electronics', 'Education', 'Financial Services', 'Food & Beverage',
  'Health & Wellness', 'Home & Garden', 'Media & Publishing', 'Non-profit', 'Retail', 'Sports & Outdoors', 'Travel & Hospitality', 'Other',
]
export const LANGUAGES: string[] = ['English', 'French', 'German', 'Italian', 'Portuguese', 'Spanish']
export const COUNTRIES: string[] = ['Australia', 'Canada', 'India', 'Ireland', 'New Zealand', 'United Kingdom', 'United States']
export const STATES: Record<string, string[]> = {
  Australia: ['Australian Capital Territory', 'New South Wales', 'Northern Territory', 'Queensland', 'South Australia', 'Tasmania', 'Victoria', 'Western Australia'],
  Canada: ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador', 'Nova Scotia', 'Ontario', 'Prince Edward Island', 'Quebec', 'Saskatchewan'],
  'United States': [
    'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho',
    'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota',
    'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina',
    'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas',
    'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming',
  ],
}
