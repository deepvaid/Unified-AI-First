import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useAccountsStore, type Account } from './useAccounts'
import { cloudRenewals, cloudsHeld, cloudsOnTrial, endCancelled, packagesAfterPurchase, renewals, termsAfterPurchase, trialOver, type PlanTerm } from '@/plg/plan'
import { merchPlanOf, type MerchPlan, type MerchTier } from '@/plg/merchandising'
import type { PackageCart } from '@/plg/merchPlans'

export { ANNUAL_DISCOUNT, addOnPrice, monthlyOn, planPrice } from '@/plg/price'

/**
 * PLG (Product-Led Growth) subscription state — trial lifecycle, per-cloud
 * plan tiers, entitlements, and demo presets. Mock-data only.
 *
 * Accounts without an explicit entry here synthesize a fully-paid default,
 * so the seed demo accounts are visually unchanged by PLG surfaces.
 */

export type PlgCloud = 'marketing' | 'commerce' | 'retail' | 'service'
export type PlanTier = 'build' | 'essential' | 'professional' | 'enterprise'
export type BillingCycle = 'monthly' | 'annual'
export type AddOnKey = 'sms_usage' | 'dedicated_ip' | 'davinci_tokens' | 'register'
export type PlgStatus = 'trialing' | 'trial_expired' | 'active' | 'grace' | 'cancelled_pending'

/** limit === -1 means unlimited */
export interface UsageMeter {
  used: number
  limit: number
}

export interface PlgUsage {
  aiTokens: UsageMeter
  sms: UsageMeter
  chatbots: UsageMeter
  emailSends: UsageMeter
  stores: UsageMeter
  skus: UsageMeter
  registers: UsageMeter
  posChannels: UsageMeter
}

/** One charge, as Billing lists it. */
export interface PlgPayment {
  /** ISO date. */
  date: string
  description: string
  /** USD, like every price here; `currency` is only how it was shown. */
  amount: number
  currency?: string
}

/** What a receipt says about the card. The number itself is never kept. */
export interface PlgCard {
  last4: string
  expiry: string
}

export interface PlgAccountState {
  mode: 'trial' | 'paid'
  status: PlgStatus
  cycle: BillingCycle
  /** ISO date the trial started (also used as subscription start for paid). */
  startedAt: string
  /** ISO date the 14-day trial ends; meaningful while mode === 'trial'. */
  trialEndsAt: string
  /** Per-cloud paid tier; empty while trialing. */
  tiers: Partial<Record<PlgCloud, PlanTier>>
  /** How each cloud is billed (`termOf` in src/plg/plan.ts); without one, a cloud follows the account's cycle and dates. */
  terms?: Partial<Record<PlgCloud, PlanTerm>>
  /** The Merchandising package bought for a store, by its sales channel. A store without one: `merchPlanOf` in src/plg/merchandising.ts. */
  merchandising?: Record<string, PlanTerm & { tier: PlanTier }>
  addOns: AddOnKey[]
  /** The add-ons paid for a year at a time; the others are monthly. */
  annualAddOns?: AddOnKey[]
  /** Newest first. */
  payments?: PlgPayment[]
  card?: PlgCard
  billingEmail?: string
  /** The currency the last plan was bought in; USD without one. */
  currency?: string
  usage: PlgUsage
  /** The account was given the web store a trial comes with. One the merchant deletes is not made again. */
  storeGiven?: true
  cancelAt?: string
  renewsAt?: string
  gracePaymentFailedAt?: string
  /** When two-step sign-in was turned on: a paid account has to have it (PlgTwoStepGate). */
  twoStepAt?: string
}

export interface TrialSignupPayload {
  firstName: string
  lastName: string
  email: string
  companyName: string
  companyUrl?: string
  /** Display name the person supplied (Trial Lab). Falls back to first + last; null keeps the account unnamed. */
  ownerName?: string | null
}

export interface PlgEntitlements {
  sms: boolean
  davinciAi: boolean
  /** -1 = unlimited */
  chatbotLimit: number
  emailSendLimit: number
  storeLimit: number
  skuLimit: number
  aiTokenLimit: number
  /** Retail Cloud levers — MRC scales on registers and POS sales channels. */
  registerLimit: number
  posChannelLimit: number
}

// ---------------------------------------------------------------------------
// Plan catalog (pricing + features per cloud, sourced from PLG Figma comps)
// ---------------------------------------------------------------------------

export interface PlanFeature {
  label: string
  included: boolean
}

export interface PlanDef {
  tier: PlanTier
  name: string
  /** USD per month, monthly billing. */
  monthly: number
  /** USD per month when billed annually; without one, the monthly price less ANNUAL_DISCOUNT (src/plg/price.ts). */
  annualMonthly?: number
  badge: string
  features: PlanFeature[]
}

export interface CloudCatalog {
  cloud: PlgCloud
  name: string
  tagline: string
  icon: string
  plans: PlanDef[]
}

const TIER_ORDER: PlanTier[] = ['build', 'essential', 'professional', 'enterprise']

export function tierRank(tier: PlanTier): number {
  return TIER_ORDER.indexOf(tier)
}

export const PLAN_CATALOG: CloudCatalog[] = [
  {
    cloud: 'marketing',
    name: 'Marketing Cloud',
    tagline: 'Email, automation, and audience growth — everything you need to reach customers.',
    icon: 'send',
    plans: [
      {
        tier: 'build',
        name: 'Build',
        monthly: 29,
        badge: 'Start here',
        features: [
          { label: '50K marketing contacts / mo', included: true },
          { label: '300K emails / mo', included: true },
          { label: '1 landing page', included: true },
          { label: '5 active journeys', included: true },
          { label: 'Da Vinci AI', included: false },
          { label: 'Relational tables', included: false },
        ],
      },
      {
        tier: 'essential',
        name: 'Essential',
        monthly: 299,
        badge: 'Grow faster',
        features: [
          { label: '250K marketing contacts / mo', included: true },
          { label: '2M emails / mo', included: true },
          { label: '3 landing pages', included: true },
          { label: '10 active journeys', included: true },
          { label: 'Da Vinci AI (sized allocation)', included: true },
          { label: 'Relational tables', included: false },
        ],
      },
      {
        tier: 'professional',
        name: 'Professional',
        monthly: 899,
        badge: 'Most popular',
        features: [
          { label: '1M marketing contacts / mo', included: true },
          { label: '10M emails / mo', included: true },
          { label: 'Unlimited landing pages', included: true },
          { label: '15 active journeys', included: true },
          { label: 'Da Vinci AI (large allocation)', included: true },
          { label: 'Relational tables', included: false },
        ],
      },
      {
        tier: 'enterprise',
        name: 'Enterprise',
        monthly: 1799,
        badge: 'For scaling',
        features: [
          { label: '5M marketing contacts / mo', included: true },
          { label: '50M emails / mo', included: true },
          { label: 'Unlimited landing pages', included: true },
          { label: 'Unlimited active journeys', included: true },
          { label: 'Da Vinci AI (custom)', included: true },
          { label: 'Relational tables', included: true },
        ],
      },
    ],
  },
  {
    cloud: 'commerce',
    name: 'Commerce Cloud',
    tagline: 'Front end to back end, everything you need on one powerful ecommerce platform.',
    icon: 'shopping-cart',
    plans: [
      {
        tier: 'build',
        name: 'Build',
        monthly: 29,
        annualMonthly: 29,
        badge: 'Start here',
        features: [
          { label: 'Up to $50K in sales a month', included: true },
          { label: '10K products', included: true },
          { label: '2 inventory locations', included: true },
          { label: '1 storefront', included: true },
          { label: 'Merchandising Basic on every store', included: true },
          { label: '5 customer groups', included: true },
          { label: 'Da Vinci AI', included: false },
        ],
      },
      {
        tier: 'essential',
        name: 'Essential',
        monthly: 199,
        badge: 'Grow faster',
        features: [
          { label: 'Up to $500K in sales a month', included: true },
          { label: 'Unlimited products', included: true },
          { label: '5 inventory locations', included: true },
          { label: '2 storefronts', included: true },
          { label: 'Merchandising Basic on every store', included: true },
          { label: 'Unlimited customer groups', included: true },
          { label: 'Da Vinci AI (sized allocation)', included: true },
        ],
      },
      {
        tier: 'professional',
        name: 'Professional',
        monthly: 789,
        badge: 'Most popular',
        features: [
          { label: 'Up to $2M in sales a month', included: true },
          { label: 'Unlimited products', included: true },
          { label: '10 inventory locations', included: true },
          { label: '5 storefronts', included: true },
          { label: 'Merchandising Basic on every store', included: true },
          { label: 'Unlimited customer groups', included: true },
          { label: 'Da Vinci AI (large allocation)', included: true },
        ],
      },
      {
        tier: 'enterprise',
        name: 'Enterprise',
        monthly: 1999,
        badge: 'For scaling',
        features: [
          { label: 'Up to $10M in sales a month', included: true },
          { label: 'Unlimited products', included: true },
          { label: 'Unlimited inventory locations', included: true },
          { label: '20 storefronts', included: true },
          { label: 'Merchandising Basic on every store', included: true },
          { label: 'Unlimited customer groups', included: true },
          { label: 'Da Vinci AI (custom)', included: true },
        ],
      },
    ],
  },
  {
    cloud: 'retail',
    name: 'Retail Cloud',
    tagline: 'Sell in store on the same catalog, orders, and customers as your online channels.',
    icon: 'store',
    plans: [
      {
        tier: 'build',
        name: 'Build',
        monthly: 29,
        badge: 'Start here',
        features: [
          { label: '1 register', included: true },
          { label: '1 POS sales channel', included: true },
          { label: '10K products, unlimited inventory locations', included: true },
          { label: 'Shared orders, products & customers', included: true },
          { label: 'Product tax categories', included: false },
        ],
      },
      {
        tier: 'essential',
        name: 'Essential',
        monthly: 249,
        badge: 'Grow faster',
        features: [
          { label: '2 registers', included: true },
          { label: '2 POS sales channels', included: true },
          { label: 'Unlimited products', included: true },
          { label: 'Product tax categories', included: true },
          { label: 'API access', included: false },
        ],
      },
      {
        tier: 'professional',
        name: 'Professional',
        monthly: 799,
        badge: 'Most popular',
        features: [
          { label: '10 registers', included: true },
          { label: 'Unlimited POS sales channels', included: true },
          { label: 'Unlimited products', included: true },
          { label: 'Product tax categories', included: true },
          { label: 'API access', included: true },
        ],
      },
      {
        tier: 'enterprise',
        name: 'Enterprise',
        monthly: 1999,
        badge: 'For scaling',
        features: [
          { label: 'Unlimited registers', included: true },
          { label: 'Unlimited POS sales channels', included: true },
          { label: 'Unlimited products', included: true },
          { label: 'Product tax categories', included: true },
          { label: 'API access + phone support', included: true },
        ],
      },
    ],
  },
  {
    cloud: 'service',
    name: 'Service Cloud',
    tagline: 'Tickets, helpdesk, and customer support.',
    icon: 'headphones',
    plans: [
      {
        tier: 'build',
        name: 'Build',
        monthly: 29,
        badge: 'Start here',
        features: [
          { label: '200 tickets / mo', included: true },
          { label: '1 support email', included: true },
          { label: '1 chatbot', included: true },
          { label: 'Da Vinci AI', included: false },
        ],
      },
      {
        tier: 'essential',
        name: 'Essential',
        monthly: 59,
        badge: 'Grow faster',
        features: [
          { label: '2,000 tickets / mo', included: true },
          { label: '2 support emails', included: true },
          { label: '3 chatbots', included: true },
          { label: 'Da Vinci AI (sized allocation)', included: true },
        ],
      },
      {
        tier: 'professional',
        name: 'Professional',
        monthly: 379,
        badge: 'Most popular',
        features: [
          { label: '6,000 tickets / mo', included: true },
          { label: '5 support emails', included: true },
          { label: '10 chatbots', included: true },
          { label: 'Da Vinci AI (large allocation)', included: true },
        ],
      },
      {
        tier: 'enterprise',
        name: 'Enterprise',
        monthly: 899,
        badge: 'For scaling',
        features: [
          { label: '20K tickets / mo', included: true },
          { label: 'Unlimited support emails', included: true },
          { label: 'Unlimited chatbots', included: true },
          { label: 'Da Vinci AI (custom)', included: true },
        ],
      },
    ],
  },
]

export interface AddOnDef {
  key: AddOnKey
  name: string
  description: string
  icon: string
  /** monthly USD; null = priced via sales */
  monthly: number | null
}

export const ADD_ON_CATALOG: AddOnDef[] = [
  {
    key: 'sms_usage',
    name: 'SMS Usage',
    description: 'Scale your sending capacity as you grow.',
    icon: 'message-square',
    monthly: null,
  },
  {
    key: 'dedicated_ip',
    name: 'Dedicated IP',
    description: 'Improve deliverability with a dedicated IP address.',
    icon: 'globe',
    monthly: 79,
  },
  {
    key: 'davinci_tokens',
    name: 'Da Vinci AI tokens',
    description: 'A pack of 500 Da Vinci credits, enough for 50 product drafts, and more room for the copilot.',
    icon: 'sparkles',
    monthly: 49,
  },
  {
    key: 'register',
    name: 'Additional register',
    description: 'Add a POS register beyond your Retail Cloud plan allowance.',
    icon: 'tablet-smartphone',
    monthly: 39,
  },
]

// ---------------------------------------------------------------------------
// Demo presets (stakeholder walkthroughs)
// ---------------------------------------------------------------------------

export type PlgDemoPreset =
  | 'trial-d3'
  | 'trial-d12'
  | 'trial-expired'
  | 'paid-build'
  | 'paid-essential'
  | 'paid-professional'
  | 'paid-enterprise'
  | 'grace'

export const PLG_DEMO_PRESETS: { key: PlgDemoPreset; label: string }[] = [
  { key: 'trial-d3', label: 'Trial — day 3' },
  { key: 'trial-d12', label: 'Trial — day 12 (expiring)' },
  { key: 'trial-expired', label: 'Trial — expired' },
  { key: 'paid-build', label: 'Paid — Build' },
  { key: 'paid-essential', label: 'Paid — Essential' },
  { key: 'paid-professional', label: 'Paid — Professional' },
  { key: 'paid-enterprise', label: 'Paid — Enterprise' },
  { key: 'grace', label: 'Payment failed (grace)' },
]

export function isPlgDemoPreset(v: unknown): v is PlgDemoPreset {
  return typeof v === 'string' && PLG_DEMO_PRESETS.some(p => p.key === v)
}

// Trial onboarding moved to its own store — see src/stores/useOnboarding.ts
// (the Get Started guide, sidebar pill, and dashboard setup widget all read it).

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'mp.plg.v1'
const LAST_NUMBER_KEY = 'mp.accounts.last-number'
const TRIAL_DAYS = 14
const DAY_MS = 86_400_000

function isoIn(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString()
}

/** Day one of a free trial. */
const freshTrial = (): PlgAccountState => ({
  mode: 'trial',
  status: 'trialing',
  cycle: 'monthly',
  startedAt: isoIn(0),
  trialEndsAt: isoIn(TRIAL_DAYS),
  tiers: {},
  addOns: [],
  usage: trialUsage(),
})

/**
 * Trial limits per the PLG PRD (MMC: no SMS + capped sends/AI, MSC: 1 chatbot, MCC: store/SKU caps).
 * Retail Cloud has no free trial, so its meters stay at zero.
 */
/** The larger of two limits; -1 is no limit. */
const larger = (a: number, b: number): number => (a === -1 || b === -1 ? -1 : Math.max(a, b))

function trialUsage(): PlgUsage {
  return {
    aiTokens: { used: 0, limit: 50_000 },
    sms: { used: 0, limit: 0 },
    chatbots: { used: 0, limit: 1 },
    emailSends: { used: 0, limit: 10_000 },
    stores: { used: 1, limit: 1 },
    skus: { used: 0, limit: 1_000 },
    registers: { used: 0, limit: 0 },
    posChannels: { used: 0, limit: 0 },
  }
}

/** What a demo account shown on a trial has used: the trial of an account someone signed up for starts at nothing. */
function sampleTrialUsage(): PlgUsage {
  const usage = trialUsage()
  usage.aiTokens.used = 12_400
  usage.chatbots.used = 1
  usage.emailSends.used = 2_350
  usage.skus.used = 148
  return usage
}

const TIER_AI_TOKENS: Record<PlanTier, number> = {
  build: 0,
  essential: 100_000,
  professional: 500_000,
  enterprise: -1,
}

const TIER_EMAIL_SENDS: Record<PlanTier, number> = {
  build: 300_000,
  essential: 2_000_000,
  professional: 10_000_000,
  enterprise: 50_000_000,
}

const TIER_CHATBOTS: Record<PlanTier, number> = {
  build: 1,
  essential: 3,
  professional: 10,
  enterprise: -1,
}

const TIER_STORES: Record<PlanTier, number> = {
  build: 1,
  essential: 2,
  professional: 5,
  enterprise: 20,
}

/** How many web stores a Commerce plan has room for. */
export const storesIn = (tier: PlanTier): number => TIER_STORES[tier]

/** MRC register allowance; extra registers are sold as the `register` add-on. */
const TIER_REGISTERS: Record<PlanTier, number> = {
  build: 1,
  essential: 2,
  professional: 10,
  enterprise: -1,
}

/** How many sales channels of type POS the plan can create. */
const TIER_POS_CHANNELS: Record<PlanTier, number> = {
  build: 1,
  essential: 2,
  professional: -1,
  enterprise: -1,
}

/**
 * Shared features follow the highest tier held across clouds — the bundling rule
 * in the packaging definition. Catalog size is shared by Commerce and Retail.
 */
function bestOf(...tiers: (PlanTier | undefined)[]): PlanTier | undefined {
  return tiers.filter((t): t is PlanTier => !!t).sort((a, b) => tierRank(b) - tierRank(a))[0]
}

/** The limits of the tiers held. `was` is what the account has used so far; a demo account has the sample figures. */
function paidUsage(tiers: Partial<Record<PlgCloud, PlanTier>>, was?: PlgUsage): PlgUsage {
  const m = tiers.marketing
  const s = tiers.service
  const c = tiers.commerce
  const r = tiers.retail
  const catalog = bestOf(c, r)
  const best = ([...Object.values(tiers)] as PlanTier[]).sort((a, b) => tierRank(b) - tierRank(a))[0]
  const usage: PlgUsage = {
    aiTokens: { used: 182_000, limit: best ? TIER_AI_TOKENS[best] : 0 },
    sms: { used: 4_820, limit: m && m !== 'build' ? 25_000 : 0 },
    chatbots: { used: 1, limit: s ? TIER_CHATBOTS[s] : 0 },
    emailSends: { used: 640_000, limit: m ? TIER_EMAIL_SENDS[m] : 0 },
    stores: { used: 1, limit: c ? TIER_STORES[c] : 0 },
    skus: { used: 3_240, limit: catalog && catalog !== 'build' ? -1 : 10_000 },
    registers: { used: 3, limit: r ? TIER_REGISTERS[r] : 0 },
    posChannels: { used: 1, limit: r ? TIER_POS_CHANNELS[r] : 0 },
  }
  if (was) for (const key of Object.keys(usage) as (keyof PlgUsage)[]) usage[key].used = was[key].used
  return usage
}

const SAMPLE_CARD: PlgCard = { last4: '4242', expiry: '12/28' }

/** A demo account's last three monthly invoices: the price of its plans, none older than the plans. */
function samplePayments(state: Pick<PlgAccountState, 'tiers' | 'addOns' | 'startedAt' | 'renewsAt'>): PlgPayment[] {
  const plans = PLAN_CATALOG.flatMap(c => c.plans.filter(p => p.tier === state.tiers[c.cloud]))
  const addOns = ADD_ON_CATALOG.filter(a => state.addOns.includes(a.key))
  const amount = [...plans, ...addOns].reduce((sum, item) => sum + (item.monthly ?? 0), 0)
  return [1, 2, 3].map((months) => {
    const date = new Date(state.renewsAt ?? Date.now())
    date.setMonth(date.getMonth() - months)
    return { date: date.toISOString(), description: `Monthly invoice, ${date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`, amount }
  }).filter(payment => payment.date >= state.startedAt)
}

/** States persisted before Retail Cloud existed lack its meters — fill them in. */
function normalizeUsage(usage: Partial<PlgUsage> | undefined): PlgUsage {
  const zero = { used: 0, limit: 0 }
  return {
    aiTokens: usage?.aiTokens ?? zero,
    sms: usage?.sms ?? zero,
    chatbots: usage?.chatbots ?? zero,
    emailSends: usage?.emailSends ?? zero,
    stores: usage?.stores ?? zero,
    skus: usage?.skus ?? zero,
    registers: usage?.registers ?? zero,
    posChannels: usage?.posChannels ?? zero,
  }
}

/** The highest account number given out here. A number is not used twice: much of what an account makes is kept under it. */
function lastAccountNumber(): number {
  try {
    return typeof window === 'undefined' ? 0 : Number(window.localStorage.getItem(LAST_NUMBER_KEY)) || 0
  } catch {
    return 0
  }
}

function readStoredStates(): Record<string, PlgAccountState> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return {}
    const stored: Record<string, PlgAccountState> = {}
    for (const [id, state] of Object.entries(parsed as Record<string, PlgAccountState | null>)) {
      if (!state || !state.tiers || !Array.isArray(state.addOns)) continue
      state.usage = normalizeUsage(state.usage)
      endCancelled(state)
      stored[id] = state
    }
    return stored
  } catch {
    return {}
  }
}

/** Synthesized "always was paid" state for seed accounts — keeps them pixel-identical. */
function defaultPaidState(account: Account): PlgAccountState {
  const tiers: Partial<Record<PlgCloud, PlanTier>> = {}
  if (account.subscriptions.includes('marketing')) tiers.marketing = 'professional'
  if (account.subscriptions.includes('commerce')) tiers.commerce = 'professional'
  if (account.subscriptions.includes('retail')) tiers.retail = 'professional'
  if (account.subscriptions.includes('service')) tiers.service = 'professional'
  const state: PlgAccountState = {
    mode: 'paid',
    status: 'active',
    cycle: 'monthly',
    startedAt: isoIn(-180),
    trialEndsAt: isoIn(-166),
    tiers,
    addOns: ['dedicated_ip'],
    card: SAMPLE_CARD,
    usage: paidUsage(tiers),
    renewsAt: isoIn(21),
  }
  return { ...state, payments: samplePayments(state) }
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const usePlgStore = defineStore('plg', () => {
  const accounts = useAccountsStore()

  /** Only demo-created or demo-overridden accounts live here. */
  const states = ref<Record<string, PlgAccountState>>(readStoredStates())
  // A demo account's plan saved before plans carried their payments gets its sample ones.
  for (const account of accounts.accounts) {
    const saved = states.value[account.id]
    if (saved && !account.owner && saved.mode === 'paid' && !saved.payments) {
      saved.payments = samplePayments(saved)
      saved.card = SAMPLE_CARD
    }
  }

  // The plan decides which clouds the account has, for the route gate and everything else that asks.
  accounts.followPlans((account) => {
    const state = states.value[account.id]
    return state ? cloudsHeld(state, !!account.owner) : null
  }, (account) => {
    const state = states.value[account.id]
    return !!account.owner && !!state && trialOver(state)
  })

  /** Takes in the plans of accounts another tab has made since this one was opened. */
  function catchUp() {
    accounts.catchUp()
    states.value = { ...readStoredStates(), ...states.value }
  }

  /** Notes that the account has had its web store. */
  function markStoreGiven(accountId: string) {
    const state = states.value[accountId]
    if (state) state.storeGiven = true
  }

  function stateFor(accountId: string): PlgAccountState {
    const stored = states.value[accountId]
    if (stored) return stored
    const account = accounts.accounts.find(a => a.id === accountId)
    return defaultPaidState(account ?? accounts.activeAccount)
  }

  const active = computed<PlgAccountState>(() => stateFor(accounts.activeId))

  /** What a store's Merchandising runs on: its package, the account's trial, or the Basic every store has. */
  function merchPlanFor(accountId: string, channelId: string): MerchPlan {
    return merchPlanOf(states.value[accountId], signedUp(accountId), channelId)
  }

  /** Someone signed up for the account here; the others came with the prototype. */
  function signedUp(accountId: string): boolean {
    return !!accounts.accounts.find(a => a.id === accountId)?.owner
  }

  const daysLeft = computed(() => {
    const ms = new Date(active.value.trialEndsAt).getTime() - Date.now()
    return Math.max(0, Math.ceil(ms / DAY_MS))
  })

  const isTrial = computed(() => active.value.mode === 'trial')
  const isExpired = computed(
    () => isTrial.value && (active.value.status === 'trial_expired' || daysLeft.value <= 0),
  )
  /** The trial ends within three days: the whole of it, or what is left beside a cloud bought early. */
  const isExpiring = computed(() => (isTrial.value ? !isExpired.value : trialClouds.value.length > 0) && daysLeft.value <= 3)

  /** True only for accounts with explicit PLG state (trial or demo-overridden). */
  const hasExplicitState = computed(() => !!states.value[accounts.activeId])

  /** The clouds still on the free trial: all of it, or what is left when one was bought early. */
  const trialClouds = computed(() => cloudsOnTrial(active.value, !!accounts.activeAccount.owner))

  /** The plan's meters. A cloud still on trial beside a bought one keeps the trial's own limit. */
  const usage = computed<PlgUsage>(() => {
    const meters = active.value.usage
    if (isTrial.value || !trialClouds.value.length) return meters
    const trial = trialUsage()
    const limited = (key: keyof PlgUsage, cloud: PlgCloud) => (trialClouds.value.includes(cloud) ? { ...meters[key], limit: trial[key].limit } : meters[key])
    return {
      ...meters,
      aiTokens: { ...meters.aiTokens, limit: larger(meters.aiTokens.limit, trial.aiTokens.limit) },
      chatbots: limited('chatbots', 'service'),
      emailSends: limited('emailSends', 'marketing'),
      stores: limited('stores', 'commerce'),
      skus: active.value.tiers.retail ? meters.skus : limited('skus', 'commerce'),
    }
  })

  const entitlements = computed<PlgEntitlements>(() => {
    const s = active.value
    if (s.mode === 'trial') {
      if (isExpired.value) {
        return {
          sms: false,
          davinciAi: false,
          chatbotLimit: 0,
          emailSendLimit: 0,
          storeLimit: 0,
          skuLimit: 0,
          aiTokenLimit: 0,
          registerLimit: 0,
          posChannelLimit: 0,
        }
      }
      return {
        sms: false,
        davinciAi: true,
        chatbotLimit: 1,
        emailSendLimit: 10_000,
        storeLimit: 1,
        skuLimit: 1_000,
        aiTokenLimit: 50_000,
        // Retail Cloud is not part of the free trial.
        registerLimit: 0,
        posChannelLimit: 0,
      }
    }
    const tiers = Object.values(s.tiers) as PlanTier[]
    const best = tiers.sort((a, b) => tierRank(b) - tierRank(a))[0]
    const m = s.tiers.marketing
    const svc = s.tiers.service
    const c = s.tiers.commerce
    const r = s.tiers.retail
    const catalog = bestOf(c, r)
    const extraRegisters = s.addOns.filter(a => a === 'register').length
    const baseRegisters = r ? TIER_REGISTERS[r] : 0
    // A cloud still on trial beside a bought one keeps what the trial gives.
    const trial = trialUsage()
    const onTrial = (cloud: PlgCloud, limit: number) => (trialClouds.value.includes(cloud) ? limit : 0)
    return {
      sms: !!m && (m !== 'build' || s.addOns.includes('sms_usage')),
      davinciAi: (!!best && best !== 'build') || trialClouds.value.length > 0,
      chatbotLimit: svc ? TIER_CHATBOTS[svc] : onTrial('service', trial.chatbots.limit),
      emailSendLimit: m ? TIER_EMAIL_SENDS[m] : onTrial('marketing', trial.emailSends.limit),
      storeLimit: c ? TIER_STORES[c] : onTrial('commerce', trial.stores.limit),
      skuLimit: catalog ? (catalog !== 'build' ? -1 : 10_000) : onTrial('commerce', trial.skus.limit) || 10_000,
      aiTokenLimit: larger(best ? TIER_AI_TOKENS[best] : 0, trialClouds.value.length ? trial.aiTokens.limit : 0),
      registerLimit: baseRegisters === -1 ? -1 : baseRegisters + extraRegisters,
      posChannelLimit: r ? TIER_POS_CHANNELS[r] : 0,
    }
  })

  // -------------------------------------------------------------------------
  // Actions
  // -------------------------------------------------------------------------

  const ACCOUNT_COLORS: Account['color'][] = ['primary', 'secondary', 'success']

  function createTrialAccount(payload: TrialSignupPayload): string {
    const numericIds = accounts.accounts
      .map(a => Number.parseInt(a.id, 10))
      .filter(n => Number.isFinite(n))
    const id = String(Math.max(2000302, lastAccountNumber(), ...numericIds) + 1)
    try {
      if (typeof window !== 'undefined') window.localStorage.setItem(LAST_NUMBER_KEY, id)
    } catch {
      // ignore storage quota / disabled errors
    }
    const initials = payload.companyName
      .split(/\s+/)
      .filter(Boolean)
      .map(w => w[0]!.toUpperCase())
      .slice(0, 2)
      .join('') || 'MP'
    const fullName = [payload.firstName, payload.lastName].map(s => s.trim()).filter(Boolean).join(' ')
    const ownerName = payload.ownerName !== undefined ? payload.ownerName : (fullName || null)
    accounts.addAccount({
      id,
      name: payload.companyName,
      initials,
      color: ACCOUNT_COLORS[accounts.accounts.length % ACCOUNT_COLORS.length]!,
      // Retail Cloud is excluded: MRC has no free trial, so it is an upgrade path only.
      subscriptions: ['commerce', 'marketing', 'analytics', 'service', 'davinci'],
      // The AppBar reads this instead of the demo identity, so a fresh trial looks like its owner.
      owner: { name: ownerName, email: payload.email, role: 'Owner' },
    })
    states.value[id] = freshTrial()
    return id
  }

  /** Ensure the active account has explicit (mutable) PLG state before editing it. */
  function ensureActiveState(): PlgAccountState {
    const id = accounts.activeId
    if (!states.value[id]) states.value[id] = stateFor(id)
    return states.value[id]!
  }

  function activatePaidPlan(options: {
    selections: Partial<Record<PlgCloud, PlanTier>>
    cycle: BillingCycle
    addOns?: AddOnKey[]
    /** Merchandising packages, by store. */
    packages?: PackageCart
    payment?: Omit<PlgPayment, 'date'> & { card?: PlgCard; billingEmail?: string }
  }) {
    const s = ensureActiveState()
    const bought = Object.keys(options.selections) as PlgCloud[]
    s.terms = termsAfterPurchase(s, bought, options.cycle)
    if (options.packages && Object.keys(options.packages).length) s.merchandising = packagesAfterPurchase(s, options.packages, options.cycle)
    if (s.mode === 'trial') s.startedAt = isoIn(0)
    s.mode = 'paid'
    s.status = 'active'
    s.cycle = options.cycle
    s.tiers = { ...s.tiers, ...options.selections }
    const newAddOns = (options.addOns ?? []).filter(key => !s.addOns.includes(key))
    s.addOns = [...s.addOns, ...newAddOns]
    if (options.cycle === 'annual') s.annualAddOns = [...(s.annualAddOns ?? []), ...newAddOns]
    s.usage = paidUsage(s.tiers, s.usage)
    s.renewsAt = renewals(s)[0]
    s.cancelAt = undefined
    s.gracePaymentFailedAt = undefined
    if (options.payment) {
      const { card, billingEmail, ...payment } = options.payment
      s.currency = payment.currency
      s.card = card ?? s.card
      s.billingEmail = billingEmail ?? s.billingEmail
      recordPayment(s, payment)
    }
  }

  function recordPayment(s: PlgAccountState, payment: Omit<PlgPayment, 'date'>) {
    s.payments = [{ ...payment, date: isoIn(0) }, ...(s.payments ?? [])]
  }

  function changeTier(cloud: PlgCloud, tier: PlanTier) {
    const s = ensureActiveState()
    s.tiers = { ...s.tiers, [cloud]: tier }
    if (s.mode === 'paid') s.usage = paidUsage(s.tiers, s.usage)
  }

  /** Moves a store to a lower package, or to the Basic it has anyway. What the store made is kept. */
  function changePackage(channelId: string, tier: MerchTier) {
    const s = ensureActiveState()
    const has = s.merchandising?.[channelId]
    if (!has) return
    const { [channelId]: _was, ...others } = s.merchandising!
    s.merchandising = tier === 'basic' ? others : { ...others, [channelId]: { ...has, tier } }
    s.renewsAt = renewals(s)[0]
  }

  /**
   * A paid account has to have two-step sign-in. Asked of the account once it has paid here: the
   * accounts that came with the prototype, and a plan put on from the demo menu, are left alone.
   */
  const needsTwoStep = computed(() => {
    const kept = states.value[accounts.activeId]
    return signedUp(accounts.activeId) && kept?.mode === 'paid' && !!kept.payments?.length && !kept.twoStepAt
  })
  function turnOnTwoStep() {
    ensureActiveState().twoStepAt = isoIn(0)
  }

  /** A store was deleted: its package goes with it. */
  function dropPackage(accountId: string, channelId: string) {
    const s = states.value[accountId]
    if (!s?.merchandising?.[channelId]) return
    delete s.merchandising[channelId]
    s.renewsAt = renewals(s)[0]
  }

  function purchaseAddOn(key: AddOnKey) {
    const s = ensureActiveState()
    if (s.addOns.includes(key)) return
    s.addOns = [...s.addOns, key]
    const def = ADD_ON_CATALOG.find(a => a.key === key)
    // Charged to the card on file; a trial has none.
    if (def?.monthly && s.card) recordPayment(s, { description: def.name, amount: def.monthly, currency: s.currency })
  }

  function cancelSubscription(_options: { reason: string; comment?: string }) {
    const s = ensureActiveState()
    s.status = 'cancelled_pending'
    // Each cloud runs to the end of its own paid period; this is the last of them.
    s.cancelAt = s.mode === 'trial' ? s.trialEndsAt : (cloudRenewals(s).pop() ?? isoIn(30))
  }

  /** Takes the cancellation back. */
  function resumeSubscription() {
    const s = ensureActiveState()
    if (s.status !== 'cancelled_pending') return
    s.status = s.mode === 'trial' ? 'trialing' : 'active'
    s.cancelAt = undefined
  }

  /** A new card on file, which also settles a failed payment. */
  function updateCard(card: PlgCard) {
    const s = ensureActiveState()
    s.card = card
    if (s.status !== 'grace') return
    s.status = 'active'
    s.gracePaymentFailedAt = undefined
  }

  function applyDemoPreset(preset: PlgDemoPreset) {
    const id = accounts.activeId
    const base = freshTrial()
    if (!signedUp(id)) base.usage = sampleTrialUsage()
    switch (preset) {
      case 'trial-d3':
        base.startedAt = isoIn(-3)
        base.trialEndsAt = isoIn(TRIAL_DAYS - 3)
        break
      case 'trial-d12':
        base.startedAt = isoIn(-12)
        base.trialEndsAt = isoIn(TRIAL_DAYS - 12)
        base.usage.aiTokens.used = 46_900
        break
      case 'trial-expired':
        base.status = 'trial_expired'
        base.startedAt = isoIn(-16)
        base.trialEndsAt = isoIn(-2)
        break
      case 'paid-build':
      case 'paid-essential':
      case 'paid-professional':
      case 'paid-enterprise': {
        const tier = preset.replace('paid-', '') as PlanTier
        base.mode = 'paid'
        base.status = 'active'
        base.tiers = { marketing: tier, commerce: tier, retail: tier, service: tier }
        base.startedAt = isoIn(-45)
        base.trialEndsAt = isoIn(-45)
        base.renewsAt = isoIn(21)
        base.usage = paidUsage(base.tiers)
        break
      }
      case 'grace':
        base.mode = 'paid'
        base.status = 'grace'
        base.tiers = { marketing: 'professional', commerce: 'professional', retail: 'professional', service: 'professional' }
        base.startedAt = isoIn(-75)
        base.trialEndsAt = isoIn(-75)
        base.renewsAt = isoIn(-4)
        base.gracePaymentFailedAt = isoIn(-4)
        base.usage = paidUsage(base.tiers)
        break
    }
    // Someone who signed up keeps no sample invoices: only a demo account is given them.
    if (base.mode === 'paid' && !accounts.activeAccount.owner) {
      base.payments = samplePayments(base)
      base.card = SAMPLE_CARD
    }
    if (states.value[id]?.storeGiven) base.storeGiven = true
    states.value[id] = base
  }

  /** Back to how the account started: one somebody signed up for is on day one of its trial, a demo account has its paid plan. */
  function resetAccount(accountId?: string) {
    const id = accountId ?? accounts.activeId
    if (states.value[id] && signedUp(id)) {
      states.value = { ...states.value, [id]: { ...freshTrial(), ...(states.value[id].storeGiven && { storeGiven: true }) } }
      return
    }
    if (states.value[id]) {
      const next = { ...states.value }
      delete next[id]
      states.value = next
    }
  }

  // Another tab bought, cancelled or signed up: follow it, or this one would offer the same plan again
  // and save its own older state over the purchase.
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.key !== STORAGE_KEY) return
      accounts.catchUp()
      states.value = readStoredStates()
    })
  }

  watch(
    states,
    (next) => {
      if (typeof window === 'undefined') return
      try {
        const text = JSON.stringify(next)
        if (text !== window.localStorage.getItem(STORAGE_KEY)) window.localStorage.setItem(STORAGE_KEY, text)
      } catch {
        // ignore storage quota / disabled errors
      }
    },
    { deep: true },
  )

  return {
    states,
    catchUp,
    markStoreGiven,
    stateFor,
    merchPlanFor,
    signedUp,
    active,
    daysLeft,
    isTrial,
    isExpired,
    isExpiring,
    hasExplicitState,
    trialClouds,
    usage,
    entitlements,
    createTrialAccount,
    activatePaidPlan,
    changeTier,
    changePackage,
    dropPackage,
    needsTwoStep,
    turnOnTwoStep,
    resumeSubscription,
    updateCard,
    purchaseAddOn,
    cancelSubscription,
    applyDemoPreset,
    resetAccount,
  }
})
