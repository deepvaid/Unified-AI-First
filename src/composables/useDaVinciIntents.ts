import { storeToRefs } from 'pinia'
import router from '@/router'
import { askGeminiResult, type GeminiFailure, type GeminiTurn } from '@/services/geminiClient'
import { goalOptions, type JourneyGoal } from '@/composables/useJourneyGenerator'
import { useDaVinciCampaignOnboarding } from '@/composables/useDaVinciCampaignOnboarding'
import type { DaVinciToastInput } from '@/composables/useDaVinciToasts'
import { generateCreateDraft, generateEnrichDraft, type CatalogVocab } from '@/composables/useCatalogGenerator'
import { useDaVinciAsks } from '@/composables/useDaVinciAsks'
import { useDaVinciJobs } from '@/composables/useDaVinciJobs'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useDaVinciToday } from '@/composables/useDaVinciToday'
import { advisorFollowUps } from '@/davinci/followUps'
import { answerJob, jobAsked, maybeJobAsked, maybeJobsAsked, type JobId } from '@/davinci/jobs/ask'
import type { JobAct, JobCardProps } from '@/davinci/jobs/card'
import { isGoods } from '@/davinci/jobs/goods'
import { isTicketAsk } from '@/davinci/jobs/tickets'
import { asksForTopSellers, onlyRepeats } from '@/davinci/shopQuestions'
import { todayAnswer, type TodayRow } from '@/davinci/today'
import { useCampaignsStore } from '@/stores/useCampaigns'
import { useCatalogCopilotStore } from '@/stores/useCatalogCopilot'
import type { Product } from '@/stores/useCommerce'
import { useContactsStore } from '@/stores/useContacts'
import type { CampaignBrief } from '@/stores/useDaVinciOnboarding'
import { useAccountsStore, type SubscriptionKey } from '@/stores/useAccounts'
import { useCopilotStore, type AddedWidgetRef, type CampaignOnboardingProps } from '@/stores/useCopilot'
import { isDashboardSourceAvailable } from '@/stores/dashboards/metricCatalog'
import { BUSINESS } from '@/business/profile'
import { describeModel, type SegmentBuilderModel } from '@/segments/model'
import { addDays, canCompare, comparedWith, dateSpan, getDateWindow, groupValues, rangeText, startOfDay } from '@/stores/dashboards/period'
import { productSales } from '@/stores/dashboards/productMix'
import type { DashboardMetricId, DashboardMetricUnit } from '@/stores/dashboards/types'
import { templateById } from '@/stores/journeyFlowData'
import { templateSetupById } from '@/stores/journeyTemplateSetup'
import { shortDate } from '@/stores/dashboards/period'
import { parseLocalDateKey } from '@/utils/localDate'
import { isTextCampaign } from '@/davinci/campaignBrief'
import { classifyIntent, type DvIntentKind } from '@/davinci/promptRouting'
import { detectEngineKey, detectEnginePage, detectJourneyGoal, emailsAsked, journeyTheme, slotVerdict, type PendingSlot } from '@/davinci/pendingSlot'
import { displayName, matchProductName, productAsked } from '@/davinci/productMatch'
import { chartPoints } from '@/davinci/revenueChart'
import { beyondTotal } from '@/davinci/figureScope'
import { namesPeriod, revenuePeriod, type RevenuePeriod } from '@/davinci/revenuePeriod'
import { moneyAsked, type MoneyFigure } from '@/davinci/moneyAsked'
import { revenueSource } from '@/davinci/revenueSource'
import type { LineKey } from '@/profit/statement'
import { useOnboardingStore } from '@/stores/useOnboarding'
import { usePlgStore } from '@/stores/usePlg'
import { useProfitStore } from '@/stores/useProfit'
import { useRbacStore } from '@/stores/useRbac'
import { useRefundsStore } from '@/stores/useRefunds'
import { isoDate } from '@/segments/describedDates'
import { answerSegmentRequest, ruleLines, sameRules } from '@/davinci/segmentRequest'
import { PLACES, STORE_MAKER_PLACE, placeById, type Place } from '@/davinci/places'
import { asksTheWay } from '@/davinci/wayfinding'
import { cloudsNamed, routeAccess, type Subscriptions } from '@/router/access'
import { useDemoTourNav, useDemoTourStore } from '@/stores/useDemoTour'
import { useMerchandisingStore, type EngineType } from '@/stores/useMerchandising'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { NO_STORE_TO_MAKE } from '@/storeMaker/conversation'
import { useStoreMakerStore } from '@/stores/useStoreMaker'
import { allTours, tourFor, type Tour, type TourId } from '@/tour/tour'
import type { RouteLocationRaw } from 'vue-router'
import { fallbackSpeech, productSpeech, segmentSpeech } from './dvIntentData'

// Unified Da Vinci intent layer — port of the Marojarvis prototype's regex
// classifier + handlers (formerly https://davinci-ai-first.vercel.app), re-domained
// to Maropost mock data. Card descriptors map 1:1 onto the existing Dv* card
// components and are rendered by DvIntentCardList on every surface (copilot
// drawer + full-screen AI experience).
//
// Per-instance (NOT a singleton): each conversation surface owns its own
// multi-turn `pending` clarification state. `handle()` is synchronous — each
// surface owns its own thinking delay.

// Classification lives in src/davinci/promptRouting.ts (pure, unit-tested); re-exported for callers.
export type { DvIntentKind }
export { classifyIntent, detectJourneyGoal }

export type DvCardDescriptor =
  | {
      type: 'campaign'
      props: {
        name: string
        subject: string
        audience: string
        audienceSize: number
        sendTime: string
        channel: string
        status?: string
        draftId?: number
        remaining?: string[]
        /** The brief it was made from: what "Change brief" starts from. */
        brief?: CampaignBrief
      }
    }
  | {
      type: 'content'
      props: {
        type: 'email' | 'product' | 'blog' | 'sms'
        title: string
        content: string
        /** The catalogue product a product draft is for — "use" opens that product rather than a new one. */
        productId?: number
      }
    }
  | {
      type: 'kpis'
      props: { kpis: Array<{ label: string; value: string; trend?: string; trendUp?: boolean; icon?: string }> }
    }
  | {
      type: 'chart'
      props: {
        title?: string
        subtitle?: string
        labels: string[]
        series: Array<{ name: string; data: number[]; isComparison?: boolean }>
        unit?: DashboardMetricUnit
        /** The dashboard metric the chart can be saved as. */
        saveMetricId?: DashboardMetricId
        /** The widget it was saved as (set by DvIntentCardList once saved). */
        savedTo?: AddedWidgetRef | null
      }
    }
  | {
      type: 'segment'
      props: {
        name: string
        rules: string[]
        estimatedSize: number
        /** What Save keeps, and Edit opens on. Not on a card from before segments drafted here had rules. */
        model?: SegmentBuilderModel
        /** The segment this card was saved as — set on the message so a remount can't save twice. */
        savedSegmentId?: number
      }
    }
  | {
      type: 'insight'
      props: {
        headline: string
        description: string
        severity?: 'info' | 'warning' | 'success' | 'error'
        icon?: string
        actionLabel?: string
        /** Where the action button goes: a place's id in src/davinci/places.ts. */
        placeId?: string
        /** Where it went before places were offered: a route name, on a card of an older conversation. */
        routeName?: string
        /** The button drafts this product in Products, with Da Vinci beside it. */
        newProduct?: string
        /** The button asks this again: the advisor could not be reached. */
        ask?: string
      }
    }
  /** The journey template that fits a request, by its id, with the way into the wizard on it (DvJourneyCard). */
  | { type: 'journey'; props: { goal: string } }
  /** The recommendation engine advised, with the shop's own products it would show (DvEngineCard). */
  | { type: 'engine'; props: { engine: string; label: string } }
  /** The way to a page: one place, or the two that fit as well as each other. */
  | { type: 'place'; props: { places: DvPlaceRef[] } }
  /** Guided tours to start: the one asked about, or all of them. */
  | { type: 'tours'; props: { tours: DvTourRef[] } }
  /** Something found, or something to do in the account, with its one button (DvJobCard). */
  | { type: 'job'; props: JobCardProps }
  /** What the shop needs from its people, as it was counted when the question was asked. */
  | { type: 'today'; props: { rows: TodayRow[] } }

/** A place as a card shows it. Plain data, so it reads the same after the conversation is restored. */
export interface DvPlaceRef {
  /** The place's id in src/davinci/places.ts. */
  id: string
  label: string
  /** "Analytics › Profit". */
  trail: string
  about: string
  /** This account's plan does not include the page: it is named, not opened. */
  locked: boolean
  /** "Commerce Cloud": what would open it, when it is locked. */
  missing?: string
  /** The guided tour the page belongs to, when the account can take it. */
  tour?: { id: TourId; name: string }
}

/** A guided tour as a card lists it. */
export interface DvTourRef {
  id: TourId
  /** "Profit tour". */
  name: string
  steps: number
  pitch: string
  locked: boolean
  missing?: string
}

export interface DvQuickReply {
  label: string
  value: string
  icon?: string
  /** Secondary line, shown by the 'list' layout only. */
  hint?: string
}

export type DvPending = PendingSlot

export interface DvIntentResult {
  intent: DvIntentKind
  /** Chat-bubble text (plain) */
  reply: string
  /** Shorter spoken variant; surfaces fall back to `reply` */
  speech?: string
  cards: DvCardDescriptor[]
  quickReplies?: DvQuickReply[]
  pending: DvPending | null
  /** Named tool steps behind this reply (DvToolSteps disclosure); omit for plain conversation. */
  steps?: string[]
  /** The campaign wizard's readiness card, when a request said enough to go straight to it. */
  onboardingCard?: CampaignOnboardingProps
  /** The quick replies answer a question of a guided flow, so they end with it. */
  bound?: boolean
  /** The message written out by the advisor as a request for one of Da Vinci's own skills. */
  request?: string
  /** What it is about, for a short message after it (src/davinci/followOn.ts). */
  about?: string
}

/** What a segment can be made of, for a request that named nothing it can use. */
const SEGMENT_CHIPS: DvQuickReply[] = [
  { label: 'Bought twice in the last 60 days', value: 'Create a segment of people who bought twice in the last 60 days', icon: 'shopping-bag' },
  { label: 'Haven’t opened an email in 45 days', value: 'Create a segment of subscribers who haven’t opened an email in 45 days', icon: 'mail' },
  { label: 'Spent over $500', value: 'Create a segment of customers who spent over $500', icon: 'dollar-sign' },
]

/**
 * Named tool steps per intent — shown live (DvToolSteps) while the reply is
 * "generating" and stamped onto the finished message. Single source of truth so
 * the live preview and the stamped result always match.
 */
export const INTENT_STEPS: Record<DvIntentKind, string[]> = {
  campaign: ['Pick audience', 'Draft email'],
  product: ['Scan catalog tone', 'Draft description'],
  revenue: ['Query revenue', 'Compare with the dates before'],
  segment: ['Scan contacts', 'Assemble rules'],
  engine: ['Match engine to page'],
  journey: ['Match journey template'],
  job: ['Look it up'],
  fallback: ['Consult Da Vinci brain'],
}

const SUGGESTION_CHIPS: DvQuickReply[] = [
  { label: 'Run a campaign', value: 'Run a campaign', icon: 'megaphone' },
  { label: 'Draft a product description', value: 'Draft a product description', icon: 'package' },
  { label: "How's revenue this week?", value: "How's revenue this week?", icon: 'trending-up' },
  { label: 'Build a VIP segment', value: 'Build a VIP customer segment', icon: 'users' },
]

/** What to say aloud after a press on a job's card: what it did, or why it did nothing. Opening a row says nothing. */
export function jobOutcome({ card, action }: { card: DvCardDescriptor; action: string }, toast: DaVinciToastInput | null): string | null {
  if (card.type !== 'job' || (action !== 'confirm' && action !== 'undo')) return null
  return toast ? [toast.title, toast.sub].filter(Boolean).join('. ') : card.props.result ?? null
}

/** The page a job is done on, where it is not Sales Orders: closed to an account, it closes the job as well. */
const PAGE_OF_JOB: Partial<Record<JobId, [route: string, place: string]>> = {
  'new-coupon': ['Coupons', 'commerce/promotions/promotions'],
  'low-stock': ['Inventory', 'products/inventory'],
  'set-price': ['Products', 'products/products'],
  'set-shown': ['Products', 'products/products'],
  'find-product': ['Products', 'products/products'],
  'move-stock': ['Inventory', 'products/inventory'],
  'change-stock': ['Inventory', 'products/inventory'],
  'new-draft': ['DraftOrders', 'commerce/orders/draft-orders'],
  'pause-campaign': ['EmailCampaigns', 'marketing/campaigns/email-campaigns'],
  'resume-campaign': ['EmailCampaigns', 'marketing/campaigns/email-campaigns'],
  'find-campaign': ['EmailCampaigns', 'marketing/campaigns/email-campaigns'],
  'compare-campaigns': ['CampaignReports', 'analytics/campaign-reports'],
  'new-text': ['SmsCampaigns', 'marketing/campaigns/sms-campaigns'],
  'tag-contacts': ['AllContacts', 'cdp/all-contacts'],
  'export-contacts': ['AllContacts', 'cdp/all-contacts'],
  'sum-up-ticket': ['Tickets', 'service/tickets'],
  'list-tickets': ['Tickets', 'service/tickets'],
  'change-tickets': ['Tickets', 'service/tickets'],
  'reply-ticket': ['Tickets', 'service/tickets'],
  'find-subscription': ['Subscribers', 'commerce/subscriptions/subscribers'],
  'list-subscriptions': ['Subscribers', 'commerce/subscriptions/subscribers'],
  'change-subscription': ['Subscribers', 'commerce/subscriptions/subscribers'],
  'open-subscription': ['Subscribers', 'commerce/subscriptions/subscribers'],
  'list-applications': ['WholesaleApplications', 'commerce/b2b/business-applications'],
  'find-application': ['WholesaleApplications', 'commerce/b2b/business-applications'],
  'list-invoices': ['TradeInvoices', 'commerce/b2b/invoices'],
  'find-invoice': ['TradeInvoices', 'commerce/b2b/invoices'],
  'invite-user': ['SettingsUsersPermissions', 'settings/users'],
}

/** What Da Vinci can't do in an account that does not have the page of the job. Without one, it is about orders. */
const CANNOT: Partial<Record<JobId, string>> = {
  'new-coupon': 'make coupons', 'low-stock': 'look at stock', 'set-price': 'change prices', 'set-shown': 'show or hide products',
  'find-product': 'look up products', 'move-stock': 'move stock', 'change-stock': 'change stock', 'new-draft': 'make orders',
  'pause-campaign': 'pause campaigns or journeys', 'resume-campaign': 'work on campaigns or journeys', 'find-campaign': 'look up campaigns or journeys', 'compare-campaigns': 'compare campaigns',
  'new-text': 'write text messages', 'tag-contacts': 'tag contacts', 'export-contacts': 'export contacts',
  'sum-up-ticket': 'sum up tickets', 'list-tickets': 'look up tickets', 'change-tickets': 'change tickets', 'reply-ticket': 'answer tickets',
  'find-subscription': 'look up subscriptions', 'list-subscriptions': 'look up subscriptions', 'change-subscription': 'change subscriptions', 'open-subscription': 'work on subscriptions',
  'list-applications': 'look up business applications', 'find-application': 'look up business applications', 'list-invoices': 'look up trade invoices', 'find-invoice': 'look up trade invoices', 'invite-user': 'invite users',
}
/** The page a card's button works for: closed, or not in the plan by now, the button does nothing. */
const PAGE_OF_ACT: Partial<Record<JobAct['kind'], string>> = {
  'new-coupon': 'Coupons', 'edit-product': 'Products', 'move-stock': 'Inventory', 'change-stock': 'Inventory', 'new-draft': 'DraftOrders', 'ship-orders': 'SalesOrders',
  'pause-campaigns': 'EmailCampaigns', 'new-text': 'SmsCampaigns', 'tag-contacts': 'AllContacts', 'export-contacts': 'AllContacts',
  'change-tickets': 'Tickets', 'ticket-reply': 'Tickets', 'change-subscription': 'Subscribers',
}

export function useDaVinciIntents() {
  // The open clarification lives in the copilot store: New chat clears it, and the drawer and the
  // full-page experience share one thread, so they share one slot.
  const { pendingSlot: pending } = storeToRefs(useCopilotStore())
  const campaignOnboarding = useDaVinciCampaignOnboarding()
  const jobs = useDaVinciJobs()
  const today = useDaVinciToday()
  /** The records of the account on screen: the demo company's, or only its own when someone signed up for it. */
  const records = useAccountRecords(currentAccountId)
  const asks = useDaVinciAsks()
  const contacts = useContactsStore()
  const accounts = useAccountsStore()

  function currentAccountId(): string {
    return String(router.currentRoute.value.params.accountId ?? '2000290')
  }

  /**
   * Hands a campaign request to the onboarding wizard, which asks for the objective
   * and audience before creating a real, editable draft. Never fabricates a draft:
   * every card it returns carries a draftId that opens the real campaign builder.
   */
  function startCampaignDiscovery(audienceHint: string): DvIntentResult {
    if (refusal('CreateCampaign')) return placeAnswer(['marketing/campaigns/email-campaigns'])
    // The brief is an email's. A text message used to come back as an email campaign without a word.
    if (isTextCampaign(audienceHint)) {
      return placeAnswer(['marketing/campaigns/sms-campaigns'], 'I can draft emails and text messages, but no push or WhatsApp messages yet.')
    }
    const accountId = String(router.currentRoute.value.params.accountId ?? '2000290')
    const response = campaignOnboarding.requestCampaign(accountId, audienceHint)

    return {
      intent: 'campaign',
      reply: response.reply,
      speech: response.speech,
      cards: response.cards ?? [],
      quickReplies: response.quickReplies,
      onboardingCard: response.onboardingCard,
      bound: true,
      pending: null,
      steps: INTENT_STEPS.campaign,
    }
  }

  /**
   * A new product, asked for where the product form's cards are not drawn (the voice page): said to be
   * something Da Vinci does, with a button that goes to Products and drafts it there. Null when this account
   * has no Catalog Co-Pilot; the description in the chat is what it gets instead.
   */
  function productHandOver(request: string): DvIntentResult | null {
    if (!useCatalogCopilotStore().ctaVisible) return null
    if (refusal('ProductNew')) return placeAnswer(['products/products'])
    const reply = 'I can draft that product. In Products I fill in the title, description, sizes and search listing for you to check, and nothing is saved until you save it.'
    return {
      intent: 'product',
      reply,
      speech: 'I can draft that for you in Products. Nothing is saved until you save it.',
      cards: [{ type: 'insight', props: { headline: 'Draft it in Products', description: `“${request}”`, severity: 'info', icon: 'package-plus', actionLabel: 'Draft it in Products', newProduct: request } }],
      pending: null,
      steps: INTENT_STEPS.product,
    }
  }

  /** An account someone signed up for that has not sold yet: the demo company's orders are not its own. */
  const nothingSold = () => records.own.value && !records.orders.value.length

  /** What to ask instead: only what this account can answer. Without Commerce there is no revenue and no product. */
  function chips(): DvQuickReply[] {
    const account = accounts.accounts.find((entry) => entry.id === currentAccountId())
    if (nothingSold()) return SUGGESTION_CHIPS.filter(({ icon }) => icon !== 'trending-up' && (icon !== 'package' || records.products.value.length))
    if (!account || isDashboardSourceAvailable('commerce', account)) return SUGGESTION_CHIPS
    return [...SUGGESTION_CHIPS.filter(({ icon }) => icon === 'megaphone' || icon === 'users'), { label: 'Show open rate trend', value: 'Show open rate trend', icon: 'trending-up' }, { label: 'Create a welcome journey', value: 'Create a welcome journey', icon: 'route' }]
  }

  /**
   * A description for the product the request names: one of the merchant's own when it is in the
   * catalogue, else whatever was described; with nothing named, the current best seller. It used to
   * alternate between two invented products ("Aurora Trail Jacket", "Coastline Canvas Tote") whatever was
   * asked. The copy comes from the Catalog Co-Pilot's generator, so every surface writes the same one.
   */
  function buildProduct(text: string): DvIntentResult {
    if (refusal('ProductNew')) return placeAnswer(['products/products'])
    const vocab: CatalogVocab = {
      categories: [...new Set(records.products.value.map((product) => product.category))],
      collections: [],
      brands: [...new Set(records.products.value.map((product) => product.vendor))],
    }
    const describe = (product: Product): string => {
      const detail = product.detail
      const outcome = generateEnrichDraft(
        {
          name: product.name,
          subtitle: detail?.subtitle ?? '',
          sku: product.sku,
          description: detail?.description ?? '',
          brand: detail?.brand ?? product.vendor,
          tag: detail?.tag ?? '',
          categories: detail?.categories ?? [product.category],
          collection: detail?.collection ?? '',
          options: detail?.options ?? [],
        },
        'description',
        text,
        vocab,
      )
      return (outcome.ok && outcome.draft.description) || detail?.description || ''
    }
    const result = (title: string, content: string, reply: string, productId?: number): DvIntentResult => ({
      intent: 'product',
      reply,
      speech: productSpeech(title),
      cards: [{ type: 'content', props: { type: 'product', title, content, productId } }],
      pending: null,
      steps: INTENT_STEPS.product,
    })

    const named = matchProductName(text, records.products.value.map((product) => product.name))
    const product = named ? records.products.value.find((entry) => entry.name === named) : undefined
    if (product) {
      const title = displayName(product.name)
      return result(title, describe(product), `Here’s a description draft for “${title}”. Copy it, or open the product to use it — nothing changes until you save.`, product.id)
    }

    // Not in the catalogue, but described ("a ceramic mug called Morning Ritual"): draft for that.
    const fresh = generateCreateDraft(text, vocab)
    if (fresh.ok && fresh.draft.title && fresh.draft.description) {
      return result(fresh.draft.title, fresh.draft.description, `Here’s a description draft for “${fresh.draft.title}”. Use it as-is, or ask me to adjust the tone.`)
    }

    // No product named: the best seller is the one most worth a fresh description.
    const topName = productSales(records.orders.value)[0]?.name
    const seller = records.products.value.find((entry) => entry.name === topName)
    const bestSeller = seller ?? records.products.value[0]
    // One named that the shop does not have: said, rather than a description of another product.
    const asked = productAsked(text)
    if (asked && bestSeller) {
      const other = displayName(bestSeller.name)
      const reply = `I couldn’t find “${asked}” in your products. Name one that is there, or tell me what it is and I’ll write from that.`
      return {
        intent: 'product', reply, speech: reply, cards: [], pending: null, steps: INTENT_STEPS.product,
        quickReplies: [{ label: `Write one for ${other}`, value: `Write a product description for ${other}`, icon: 'package' }],
      }
    }
    if (bestSeller) {
      const title = displayName(bestSeller.name)
      return result(title, describe(bestSeller), `You didn’t name a product, so I drafted one for ${seller ? 'your best seller, ' : ''}“${title}”. Name another and I’ll write that instead.`, bestSeller.id)
    }
    const reply = 'There are no products in this catalogue yet. Add one in Products and I’ll draft its description.'
    return { intent: 'product', reply, speech: reply, cards: [], pending: null, steps: INTENT_STEPS.product }
  }

  /** "Nov 1–30", and with its years when it crosses one: "Dec 31, 2025 – Dec 25, 2026". */
  const spanText = (from: Date, to: Date): string => (from.getFullYear() === to.getFullYear() ? dateSpan(from, to) : rangeText(from, to))

  /** How many calendar months a span covers: running costs are paid by the month, and the report counts them so. */
  function monthsBetween(from: Date, to: Date): number {
    let months = 0
    for (let day = from; day <= to; day = addDays(day, 1)) months += 1 / new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate()
    return months
  }

  /** The demo company's orders are kept a year back. An account's own begin with it: before that there were none, which is $0. */
  const firstOrderDay = (now: Date) => (records.own.value ? new Date(0) : addDays(startOfDay(now), 1 - BUSINESS.historyDays))

  /**
   * A figure of the Profit report for the dates the question names: worked out by the report's own statement, so
   * it is the one the dashboard's Net revenue card and the report show.
   */
  function buildMoney(figure: MoneyFigure, text: string, now: Date): DvIntentResult {
    const answer = (reply: string, rest: Partial<DvIntentResult> = {}): DvIntentResult =>
      ({ intent: 'revenue', reply: levelled(reply), speech: levelled(reply), cards: [], pending: null, steps: INTENT_STEPS.revenue, ...rest })
    const page = placeById(figure === 'refunds' ? 'analytics/refunds' : 'analytics/profit')!
    const open = { cards: [placeCard([page])] }
    // "Facebook ads" names where they ran, not a sales channel.
    if (figure !== 'marketing' && revenueSource(text).counts) return answer(`I work that out for the whole business. ${page.label} splits it by sales channel.`, open)

    const named = revenuePeriod(text, now)
    // "October and November compared": told from the later one, as revenue is.
    const later = named.against && getDateWindow(named.against.filters, now).currentStart > getDateWindow(named.filters, now).currentStart
    const { phrase, filters, unread } = later ? named.against! : named
    const other = later ? named : named.against
    if (unread) return answer(`I can’t tell which dates “${unread}” means. Give me dates, such as “in November” or “from Oct 1 to Oct 31”.`)
    const window = getDateWindow(filters, now)
    const against = other && getDateWindow(other.filters, now)
    if (window.currentStart > now) return answer(`There is nothing to count ${phrase} yet: those dates are still to come.`)
    const firstDay = firstOrderDay(now)
    const early = window.currentStart < firstDay ? phrase : against && against.currentStart < firstDay ? other!.phrase : null
    if (early) {
      const since = firstDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      return answer(`Your orders here go back to ${since}, so I can’t give you that ${early}.`, open)
    }

    const money = (value: number) => Math.abs(value).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
    const ago = (day: Date) => Math.round((startOfDay(now).getTime() - startOfDay(day).getTime()) / 86_400_000)
    const read = (from: Date, to: Date) => {
      const statement = useProfitStore().totalsFor(Math.max(0, ago(to)), ago(from) + 1, from.getDate() === 1 ? monthsBetween(from, to) : undefined)
      const line = (key: LineKey) => Math.abs(statement.lines.find((entry) => entry.key === key)?.amount ?? 0)
      const between = (day: string) => day >= isoDate(from) && day <= isoDate(to)
      const refunds = figure === 'refunds' ? useRefundsStore().refunds.filter((refund) => between(refund.day.slice(0, 10))) : []
      return { statement, line, refunds, refunded: refunds.reduce((sum, refund) => sum + refund.amount, 0) }
    }
    const current = read(window.currentStart, window.currentEnd)
    const previous = against ? read(against.currentStart, against.currentEnd)
      : canCompare(filters, window, BUSINESS.historyDays, now) ? read(window.previousStart, window.previousEnd) : null
    const amountOf = (period: typeof current): number => {
      switch (figure) {
        case 'net': return period.statement.revenue
        case 'refunds': return period.refunded
        case 'marketing': return period.line('marketing')
        case 'fees': return period.line('paymentFees') + period.line('marketplaceFees')
        case 'shipping': return period.line('shipping')
        case 'cogs': return period.line('cogs')
        case 'profit': return period.statement.contribution
      }
    }
    const amount = amountOf(current)
    const before = previous ? amountOf(previous) : 0
    // 25 days beside 30 are told, and no percentage makes them look alike: the same rule as revenue.
    const uneven = !!against && Math.abs(against.days - window.days) > 3
    const change = before && !uneven ? ((amount - before) / Math.abs(before)) * 100 : null
    const compared = comparedWith(filters, window)
    const than = /^previous/.test(compared.long) ? `the ${compared.long}` : compared.long
    const versus = other ? `, against ${before < 0 ? 'a loss of ' : ''}${money(before)} ${other.phrase}${change === null ? '' : ` (${change >= 0 ? 'up' : 'down'} ${Math.abs(change).toFixed(1)}%)`}`
      : change === null ? '' : `, ${change >= 0 ? 'up' : 'down'} ${Math.abs(change).toFixed(1)}% on ${filters.rangePreset === 'last_7_days' ? 'the week before' : than}`
    const when = /\d/.test(phrase) && !/^in (?:the last )/.test(phrase) ? phrase : `${phrase} (${spanText(window.currentStart, window.currentEnd)})`
    const is = window.currentEnd >= now ? 'is' : 'was'
    const { detail, netIncome } = current.statement
    const estimate = figure === 'shipping' ? detail.shipping.estimated : figure === 'cogs' ? detail.cogs.estimated > 0 : false

    const NAMES: Record<MoneyFigure, string> = {
      net: 'Net revenue', refunds: 'Refunds', marketing: 'Ad spend', fees: 'Fees', shipping: 'Shipping and packaging', cogs: 'Cost of goods', profit: 'Contribution profit',
    }
    const reply = {
      net: `Net revenue ${when} ${is} ${money(amount)}${versus}. That is what you kept of ${money(detail.revenue.booked)} in sales, after refunds, cancelled orders and tax.`,
      refunds: `You gave back ${money(amount)} ${when}, in ${current.refunds.length} ${current.refunds.length === 1 ? 'refund' : 'refunds'}${versus}.`,
      marketing: `You spent ${money(amount)} on ads ${when}${versus}.${/\b(?:google|meta|facebook|instagram|tiktok)\b/i.test(text) ? ' That is all your ads together: I can’t split it by where they ran.' : ''}`,
      fees: `Fees ${when} came to ${money(amount)}${versus}: ${money(current.line('paymentFees'))} for payments and ${money(current.line('marketplaceFees'))} to marketplaces.`,
      shipping: `Shipping and packaging ${when} cost ${estimate ? 'about ' : ''}${money(amount)}${versus}, for ${detail.shipping.orders.toLocaleString('en-US')} orders.${estimate ? ' It is an estimate per order.' : ''}`,
      cogs: `Cost of goods ${when} ${is} ${estimate ? 'about ' : ''}${money(amount)}${versus}.${estimate ? ' Products with no cost price are estimated.' : ''}`,
      profit: `Contribution profit ${when} ${is} ${amount < 0 ? 'a loss of ' : ''}${money(amount)}${versus}: what is left of ${money(current.statement.revenue)} net revenue after goods, fees, shipping and ads${current.statement.revenue > 0 ? `, ${(amount / current.statement.revenue * 100).toFixed(1)}% of it` : ''}.${
        netIncome === null ? '' : ` After running costs and tax, net income is ${netIncome < 0 ? 'a loss of ' : ''}${money(netIncome)}.`}`,
    }[figure]
    return answer(reply, {
      // Said aloud: the figure and its dates in words, and not what it is made of.
      speech: `${reply.replace(/ \([^)]*\d[^)]*\)/g, '').split(/(?<=\.)\s|: /)[0]!.replace(/\.$/, '')}.`,
      cards: [
        { type: 'kpis', props: { kpis: [{ label: NAMES[figure], value: `${amount < 0 ? '−' : ''}${money(amount)}`, ...(change === null ? {} : { trend: `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`, trendUp: figure === 'net' || figure === 'profit' ? change >= 0 : undefined }) }] } },
        placeCard([page]),
      ],
    })
  }

  /** A name as the merchant wrote it: the rules read in small letters. */
  const asTyped = (words: string, text: string): string => new RegExp(words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'), 'i').exec(text)?.[0] ?? words
  /** "Down 0.0% on the week before" is level with it. */
  const levelled = (reply: string): string => reply.replace(/\b(?:up|down) 0\.0% on /g, 'level with ').replace(/so it is (?:up|down) 0\.0%/g, 'so it is about the same').replace(/ \((?:up|down) 0\.0%\)/g, ' (about the same)')

  /** The same question without the part it names: its measure, its dates and its sales channel. */
  function wholeQuestion(text: string, now: Date): string {
    const { phrase, against } = revenuePeriod(text, now)
    const measure = /\b(?:how many|number of)\b.*\borders?\b/i.test(text) ? 'How many orders' : /\b(?:aov|average order)\b/i.test(text) ? 'Average order value' : /\bnet (?:revenue|sales|turnover)\b/i.test(text) ? 'Net revenue' : 'Revenue'
    return [measure, namesPeriod(text, now) ? phrase : '', against ? `compared to ${against.phrase.replace(/^in /, '')}` : '', revenueSource(text).phrase].filter(Boolean).join(' ') || 'Revenue'
  }

  /**
   * The period the question names (src/davinci/revenuePeriod.ts), the last 7 days when it names none,
   * against the dates before it: the same orders and the same date rules as the dashboard's own cards.
   */
  function buildRevenue(text: string): DvIntentResult {
    const answer = (reply: string, rest: Partial<DvIntentResult> = {}): DvIntentResult =>
      ({ intent: 'revenue', reply: levelled(reply), speech: levelled(reply.replace(/ \([^)]*\d[^)]*\)/g, '')), cards: [], pending: null, steps: INTENT_STEPS.revenue, ...rest })

    // Revenue is a Commerce number. Without Commerce there is nothing to report — the card used
    // to show the (global) mock store's revenue to a marketing-only account.
    const account = accounts.accounts.find((entry) => entry.id === currentAccountId())
    if (account && !isDashboardSourceAvailable('commerce', account)) {
      if (accounts.trialEnded) return answer(trialOver('revenue is closed for now'), { cards: [plansCard()] })
      return answer('This account doesn’t have Commerce, so there is no revenue to report yet. Once a store is connected I can break it down by day and by channel.', { quickReplies: chips() })
    }

    if (nothingSold()) return answer('There are no orders in this account yet, so there is no revenue to report. Ask again after your first sale.', { quickReplies: chips() })

    const now = new Date()
    const figure = moneyAsked(text)
    const source = revenueSource(text)
    // Ads are connected nowhere in the prototype: the demo company's spend is stated, an account of one's own has none to read.
    if (records.own.value && figure === 'marketing') return answer('No ad account is connected yet, so I can’t see what you spend on ads.')
    if (figure) return buildMoney(figure, text, now)
    if (source.elsewhere) {
      const summary = placeById('analytics/sales-summary')!
      return answer(`I count revenue by where an order was placed, not by what brought the shopper. Sales Summary splits it by source, ${source.elsewhere} included.`, { cards: [placeCard([summary])] })
    }
    // "Revenue from helmets", "sales tax", "our goal": a total is no answer, and is not given as if it were.
    const { unread } = revenuePeriod(text, now)
    if (unread) return answer(`I can’t tell which dates “${unread}” means. Give me dates, such as “in November” or “from Oct 1 to Oct 31”.`)
    const beyond = beyondTotal(text, now)
    const whole = `Revenue ${revenuePeriod(text, now).phrase}`
    const total = { quickReplies: [{ label: whole, value: whole, icon: 'trending-up' }] }
    // The figure is given all the same, with what it covers said first: a word that is only not known costs a sentence.
    if (beyond?.kind === 'part') {
      const all = buildRevenue(wholeQuestion(text, now))
      const covers = `I can’t split ${/\borders?\b/i.test(text) && !/\b(?:revenue|sales|sell|sold|make|made|making)\b/i.test(text) ? 'orders' : 'revenue'} by “${asTyped(beyond.what, text)}”. For ${source.phrase ? `everything ${source.phrase}` : 'the whole shop'}: `
      const lower = (words: string) => words.replace(/^[A-Z](?=[a-z ])/, (letter) => letter.toLowerCase())
      return { ...all, reply: covers + lower(all.reply), speech: covers + lower(all.speech ?? all.reply), quickReplies: undefined }
    }
    if (beyond?.kind === 'goal') return answer('Your revenue and profit goals, and how far along they are, are on the Profit report.', { cards: [placeCard([placeById('analytics/profit')!])], ...total })
    if (beyond?.kind === 'tax') return answer('The sales tax you collected and passed on is a line under Net revenue in the Profit report.', { cards: [placeCard([placeById('analytics/profit')!])], ...total })
    const perDay = beyond?.kind === 'average' && !/customer|visitor|head|hour|typical|usual|normal/.test(beyond.what)
    const extreme = beyond?.kind === 'best' && !/\b(?:weeks?|months?|hours?)\b/.test(beyond.what)
    if (beyond && !perDay && !extreme) return answer(`I have totals for dates you name, not a figure for “${beyond.what}”.`, total)
    // A day's average needs more than a week to say anything.
    const named = perDay && !namesPeriod(text, now) ? revenuePeriod('revenue in the last 30 days', now) : revenuePeriod(text, now)
    // "October and November compared": told from the later one, whichever was said first.
    const starts = (period: RevenuePeriod) => getDateWindow(period.filters, now).currentStart
    const later = named.against && starts(named.against) > starts(named)
    const { phrase, filters } = later ? named.against! : named
    const other = later ? named : named.against
    const counted = source.counts ? records.orders.value.filter((order) => source.counts!(order.salesChannel)) : records.orders.value
    if (source.counts && !counted.length) return answer(`There are no orders ${source.phrase} in this account.`)
    const asked = getDateWindow(filters, now)
    const isWeek = filters.rangePreset === 'last_7_days' && !other
    const firstDay = firstOrderDay(now)
    const since = firstDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    if (asked.currentStart > now) return answer(`There is no revenue ${phrase} yet: those dates are still to come.`)
    if (asked.currentEnd < firstDay) return answer(`Your orders here go back to ${since}, so I can’t give you revenue ${phrase}.`)
    // Dates that begin before the first order: counted, and said to be, from that day on.
    const cut = asked.currentStart < firstDay
    const window = cut ? getDateWindow({ ...filters, rangePreset: 'custom', startDate: isoDate(firstDay), endDate: isoDate(asked.currentEnd) }, now) : asked

    const sumTotal = (orders: Array<{ total: string }>) => orders.reduce((sum, order) => sum + parseFloat(order.total), 0)
    /** One period's orders, and what they came to on each of its days. */
    const read = (from: Date, to: Date) => {
      // Days are built from date parts, not `+ N * 86_400_000`, so a DST change can't slide an order into its neighbouring day.
      const daily = new Map<number, number>()
      for (let day = startOfDay(from); day <= to; day = addDays(day, 1)) daily.set(day.getTime(), 0)
      const orders = counted.filter((order) => {
        const day = startOfDay(parseLocalDateKey(order.date)).getTime()
        if (!daily.has(day)) return false
        daily.set(day, daily.get(day)! + parseFloat(order.total))
        return true
      })
      return { orders: orders.length, revenue: sumTotal(orders), daily: [...daily.values()] }
    }
    const current = read(window.currentStart, window.currentEnd)
    if (perDay || extreme) {
      // A small shop's day can come to less than a dollar, which is not $0.
      const dollars = (value: number) => value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: value > 0 && value < 10 ? 2 : 0 })
      const when = `${phrase} (${spanText(window.currentStart, window.currentEnd)})`
      if (!current.orders) return answer(`There were no orders${source.phrase && ` ${source.phrase}`} ${when}.`, total)
      if (perDay && /\borders?\b/i.test(text)) return answer(`On average you had ${(current.orders / current.daily.length).toLocaleString('en-US', { maximumFractionDigits: current.orders < current.daily.length ? 2 : 0 })} orders a day${source.phrase && ` ${source.phrase}`} ${when}: ${current.orders.toLocaleString('en-US')} over ${current.daily.length} ${current.daily.length === 1 ? 'day' : 'days'}.`, total)
      if (perDay) return answer(`On average you made ${dollars(current.revenue / current.daily.length)} a day${source.phrase && ` ${source.phrase}`} ${when}: ${dollars(current.revenue)} over ${current.daily.length} days.`, total)
      const worst = /worst|slowest|quietest|lowest|weakest/.test(beyond!.what)
      const figure = worst ? Math.min(...current.daily) : Math.max(...current.daily)
      const day = addDays(window.currentStart, current.daily.indexOf(figure))
      return answer(`Your ${worst ? 'lowest' : 'best'} day${source.phrase && ` ${source.phrase}`} ${when} was ${day.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}, with ${dollars(figure)}.`, total)
    }
    // "Compare Amazon and eBay": each on its own, not the two added up.
    if (source.each && !other) {
      const dollars = (value: number) => value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
      const each = source.each.map((channel) => {
        const of = counted.filter((order) => channel.counts(order.salesChannel)).filter((order) => { const day = startOfDay(parseLocalDateKey(order.date)); return day >= startOfDay(window.currentStart) && day <= window.currentEnd })
        return { phrase: channel.phrase, orders: of.length, revenue: sumTotal(of) }
      }).sort((a, b) => b.revenue - a.revenue)
      const lines = each.map(({ phrase, orders, revenue }) => `${dollars(revenue)} ${phrase} across ${orders.toLocaleString('en-US')} ${orders === 1 ? 'order' : 'orders'}`)
      return answer(`Revenue ${phrase} (${spanText(window.currentStart, window.currentEnd)}) was ${lines.slice(0, -1).join(', ')} and ${lines[lines.length - 1]}.`, {
        cards: [{ type: 'kpis', props: { kpis: each.map(({ phrase, revenue }) => ({ label: phrase.replace(/^(?:from |in )(?:the )?/, '').replace(/^./, (c) => c.toUpperCase()), value: dollars(revenue), icon: 'dollar-sign' })) } }],
      })
    }
    const against = other && getDateWindow(other.filters, now)
    if (against && against.currentStart < firstDay) return answer(`Your orders here go back to ${since}, so I can’t compare with revenue ${other!.phrase}.`)
    const before = against ? read(against.currentStart, against.currentEnd)
      : canCompare(filters, window, BUSINESS.historyDays, now) ? read(window.previousStart, window.previousEnd) : null
    const previous = before?.revenue ? before : null
    const aov = (period: typeof current) => (period.orders ? period.revenue / period.orders : 0)

    const pct = (value: number, base: number) => (base ? ((value - base) / base) * 100 : 0)
    const trend = (value: number, base: number | undefined) => {
      if (base === undefined) return {}
      const change = pct(value, base)
      // Flat is neither good nor bad — leave `trendUp` unset so it reads neutral, not green.
      return { trend: `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`, trendUp: Math.abs(change) < 0.05 ? undefined : change >= 0 }
    }
    const money = (value: number) =>
      value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
    const count = (value: number) => value.toLocaleString('en-US')

    const from = source.phrase && ` ${source.phrase}`
    const revenueChange = pct(current.revenue, previous?.revenue ?? 0)
    const direction = revenueChange >= 0 ? 'up' : 'down'
    const span = spanText(window.currentStart, window.currentEnd)
    const compared = other ? { long: other.phrase.replace(/^(?:in|on) (?:the )?/, '') } : comparedWith(filters, window)
    const than = /^previous/.test(compared.long) ? `the ${compared.long}` : compared.long
    const orders = `${count(current.orders)} ${current.orders === 1 ? 'order' : 'orders'}`
    // The dates beside a name for them: "last month (Nov 1–30)", but not "on Dec 5 (Dec 5)".
    const dated = /\d/.test(phrase) && !/^in (?:the last )/.test(phrase) ? phrase : `${phrase} (${span})`
    const partly = cut ? ` Your orders here go back to ${since}, so it is counted from then.${/^in [A-Z][a-z]+ 20/.test(phrase) ? ' Monthly Analytics has the whole month.' : ''}` : ''

    /** A week beside a year: both are told, and no percentage or second line makes them look alike. */
    const uneven = !!against && Math.abs(against.days - window.days) > 3
    const capital = (words: string) => words.replace(/^./, (letter) => letter.toUpperCase())
    /** Nothing to compare with is said, not left out. */
    const noneBefore = other && before && !before.orders ? ` ${capital(other.phrase)} there were no orders.` : ''

    // What was asked for comes first: orders, or the average order value, with the revenue behind it.
    const focus = /\b(?:how many|number of)\b.*\borders?\b/i.test(text) ? 'orders' : /\b(?:aov|average order value|average order)\b/i.test(text) ? 'average' : 'revenue'
    // Each day of this week beside the same weekday a week earlier; a longer period in weeks or months.
    const { labels, groups, by } = chartPoints(window)
    const chart: DvCardDescriptor = {
      type: 'chart',
      props: {
        title: `Revenue${from} · ${isWeek ? 'last 7 days' : phrase.replace(/^(?:in|on) (?:the )?/, '')}`,
        // The total and its change are the figures above the line. What they are against is said here when the sentence does not.
        subtitle: `Gross${by && `, ${by}`}${focus !== 'revenue' && previous && !uneven ? `, compared with ${isWeek ? 'the week before' : than}` : ''}`,
        labels: isWeek ? groups.map(({ from }) => addDays(window.currentStart, from).toLocaleDateString('en-US', { weekday: 'short' })) : labels,
        series: [
          { name: 'Revenue', data: groupValues(current.daily, groups).map(Math.round) },
          ...(previous && !uneven ? [{ name: isWeek ? 'Previous 7 days' : other ? capital(compared.long) : 'Before', data: groupValues(previous.daily, groups).map(Math.round), isComparison: true }] : []),
        ],
        unit: 'currency',
        // The dashboard's widget counts every channel, so a chart of one is not offered as that widget. A new account's dashboard takes none yet.
        saveMetricId: source.counts || records.own.value ? undefined : 'commerce_revenue_over_time',
      },
    }

    const is = window.currentEnd >= now ? 'is' : 'was'
    const change = previous ? `, ${direction} ${Math.abs(revenueChange).toFixed(1)}% on ${isWeek ? 'the week before' : than}` : ''
    const plain = isWeek && !source.counts && previous && focus === 'revenue'
    const reply = plain
      ? `Revenue is ${direction} ${Math.abs(revenueChange).toFixed(1)}% on the week before — ${money(current.revenue)} across ${orders} in the last 7 days.`
      : other && previous && focus !== 'revenue' ? `${focus === 'orders' ? `You had ${orders}${from} ${dated}. ${capital(other.phrase)} it was ${count(previous.orders)}` : `The average order${from} ${dated} ${is} ${money(aov(current))}. ${capital(other.phrase)} it was ${money(aov(previous))}`}${uneven && focus === 'orders' ? '' : (() => { const change = focus === 'orders' ? pct(current.orders, previous.orders) : pct(aov(current), aov(previous)); return `, so it is ${change >= 0 ? 'up' : 'down'} ${Math.abs(change).toFixed(1)}%` })()}.${partly}`
      : other && previous ? `Revenue${from} ${dated} ${is} ${money(current.revenue)} across ${orders}. ${capital(other.phrase)} it was ${money(previous.revenue)} across ${count(previous.orders)}${uneven ? '' : `, so it is ${direction} ${Math.abs(revenueChange).toFixed(1)}%`}.${partly}`
      : focus === 'orders' ? `You had ${orders}${from} ${dated}, worth ${money(current.revenue)}.${noneBefore}${partly}`
        : focus === 'average' ? `The average order${from} ${dated} ${is} ${money(aov(current))}: ${money(current.revenue)} across ${orders}.${noneBefore}${partly}`
          : `Revenue${from} ${dated} ${is} ${money(current.revenue)} across ${orders}${change}.${noneBefore}${partly}`

    return answer(reply, {
      // Said aloud in whole percent. A change that rounds to nothing is "about level": "down 0 percent" was heard for -0.3%.
      speech: !plain ? (focus === 'revenue' && !other ? `Revenue${from} ${phrase} ${is} ${money(current.revenue)}, across ${orders}.` : reply.replace(` (${span})`, ''))
        : Math.round(revenueChange) === 0
          ? `Revenue is about level with the week before — ${money(current.revenue)}, across ${orders} in the last 7 days.`
          : `Revenue is ${direction} ${Math.abs(Math.round(revenueChange))} percent on the week before — ${money(current.revenue)}, across ${orders} in the last 7 days.`,
      cards: [
        {
          type: 'kpis',
          props: {
            // The one asked about first: it is the large one.
            kpis: [
              { of: 'revenue', label: 'Revenue (gross)', value: money(current.revenue), ...trend(current.revenue, uneven ? undefined : previous?.revenue) },
              { of: 'orders', label: 'Orders', value: count(current.orders), ...trend(current.orders, uneven ? undefined : previous?.orders) },
              { of: 'average', label: 'Avg order value', value: money(aov(current)), ...trend(aov(current), previous && !uneven ? aov(previous) : undefined) },
            ].sort((a, b) => Number(b.of === focus) - Number(a.of === focus)).map(({ of: _of, ...kpi }) => kpi),
          },
        },
        // One day is no line.
        ...(window.days > 1 ? [chart] : []),
      ],
    })
  }

  /** Who a segment is cut from, as the segment builder counts it: the subscribed contacts. */
  const segmentAudience = () => records.contacts.value.filter((contact) => contact.status === 'Subscribed').length

  /**
   * The segment the request describes, measured against the segments this account already has
   * (src/davinci/segmentRequest.ts). What the request says that a segment cannot test is named, and with
   * nothing it can test Da Vinci asks who should be in it.
   */
  function buildSegment(text: string): DvIntentResult {
    const { spec, unused, existing, size: estimate } = answerSegmentRequest(text, contacts.segments, segmentAudience())
    // The estimate is made for the demo company's size. An account of one's own is counted, contact by contact.
    const size = records.own.value && spec && !existing ? contacts.sizeHere({ matchLogic: 'all', nextGen: spec.model }) : estimate
    if (!spec) {
      pending.value = { intent: 'segment', slot: 'condition', context: {} }
      const cannot = unused.length ? `I can’t match contacts on ${unused.map((part) => `“${part}”`).join(' or ')}. ` : ''
      const reply = `${cannot}Who should be in it? I can use what people ordered or spent, the emails and texts they opened or clicked, when they joined and their email domain.`
      return {
        intent: 'segment',
        reply,
        speech: `${cannot}Who should be in it?`,
        cards: [],
        quickReplies: SEGMENT_CHIPS,
        pending: pending.value,
      }
    }
    const count = size.toLocaleString('en-US')
    if (existing) {
      // Already in the account: show it with its real count and rules (the card reads as saved) rather than draft a twin.
      return {
        intent: 'segment',
        reply: `You already have this one: “${existing.name}” holds ${count} contacts. Open it in Segments, or tell me how you’d change it.`,
        speech: `You already have a ${existing.name} segment, with ${count} contacts.`,
        cards: [{ type: 'segment', props: { name: existing.name, rules: existing.nextGen ? ruleLines(existing.nextGen) : [...spec.rules], estimatedSize: size, savedSegmentId: existing.id } }],
        pending: null,
        steps: INTENT_STEPS.segment,
      }
    }
    const left = unused.length ? ` Not used: ${unused.join(', ')}.` : ''
    return {
      intent: 'segment',
      reply: `“${spec.name}” is drafted.${left}${size ? '' : ' No contact matches it yet: it fills as they come in.'} Save it to add it to your segments; nothing is sent to it.`,
      speech: (size ? (records.own.value ? `Your ${spec.spokenName} segment is ready, with ${count} ${size === 1 ? 'contact' : 'contacts'}.` : segmentSpeech(spec.spokenName, size)) : `Your ${spec.spokenName} segment is drafted. No contact matches it yet.`) + left,
      // A fresh props object per message: the card records `savedSegmentId` on it once saved.
      cards: [{ type: 'segment', props: { name: spec.name, rules: [...spec.rules], estimatedSize: size, model: spec.model } }],
      pending: null,
      steps: INTENT_STEPS.segment,
    }
  }

  /**
   * `unavailable` labels the canned reply when the Gemini advisor could not answer — otherwise a
   * merchant cannot tell a real answer from the fallback. `busy` (rate-limited / too slow) is worth
   * retrying in a moment; `offline` is not reachable at all.
   */
  function buildFallback(unavailable?: GeminiFailure, asked?: string): DvIntentResult {
    // Said once, in the sentence. The question has left the message box: the button sends it again.
    const failed = (reply: string, speech: string, headline: string): DvIntentResult => ({
      intent: 'fallback', reply, speech, quickReplies: chips(), pending: null,
      cards: asked ? [{ type: 'insight', props: { headline, description: '', severity: 'warning', actionLabel: 'Try again', ask: asked } }] : [],
    })
    if (unavailable === 'no-connection') return failed('You’re offline, so I can’t answer that one yet.', 'You’re offline, so I can’t answer that one yet.', 'You’re offline')
    if (unavailable === 'busy') return failed('The advisor is busy right now, so I can’t answer that one yet.', 'The advisor is busy right now. Try again in a moment.', 'Advisor busy')
    if (unavailable === 'offline') {
      return failed('The advisor is offline right now, so I can’t answer that one.', 'The advisor is offline right now. I can still run campaigns, draft product copy, report on revenue, or build segments.', 'Advisor offline')
    }
    return {
      intent: 'fallback',
      reply: 'I can run campaigns, draft product copy, report on revenue and build segments. Try one of these:',
      speech: fallbackSpeech,
      cards: [],
      quickReplies: chips(),
      pending: null,
    }
  }

  /** Synchronous — consumes/sets `pending` for multi-turn clarification. */
  // ── Recommendation-engine advisor (Merchandise → engine wizard hand-off) ──
  const ENGINE_ADVICE: Record<string, { type: EngineType; label: string; why: string; icon: string }> = {
    popular: { type: 'popular_products', label: 'Popular Products', why: 'best sellers are the safest high-engagement default for broad traffic', icon: 'trending-up' },
    newest: { type: 'newest_products', label: 'Newest Products', why: 'it keeps returning shoppers seeing your fresh stock first', icon: 'package-plus' },
    trending: { type: 'new_trending', label: 'Trending Products', why: 'it surfaces items gaining momentum before they peak', icon: 'flame' },
    personalized: { type: 'personalized', label: 'Personalized', why: 'it adapts to each shopper’s browsing and purchase history', icon: 'sparkles' },
    fbt: { type: 'frequently_purchased_together', label: 'Frequently Purchased Together', why: 'it lifts basket size right where purchase intent is highest', icon: 'shopping-basket' },
    recent: { type: 'recently_viewed', label: 'Recently Viewed', why: 'it picks shoppers up exactly where they left off', icon: 'history' },
  }

  const ENGINE_PAGE_DEFAULTS: Record<string, string> = {
    Home: 'personalized',
    Category: 'trending',
    Product: 'fbt',
    Cart: 'fbt',
    Custom: 'popular',
  }

  function buildEngineAdvice(text: string, context: Record<string, string>): DvIntentResult {
    const page = detectEnginePage(text) ?? context.page ?? null
    // Only what the store on screen can make: its package may leave a type out, or a trial have its one already.
    const merch = useMerchandisingStore()
    const canMake = (k: string) => !merch.activeChannelId || !ENGINE_ADVICE[k] || merch.engineRoom(ENGINE_ADVICE[k]!.type) === null
    const asked = detectEngineKey(text) ?? (page ? ENGINE_PAGE_DEFAULTS[page] : null) ?? 'personalized'
    const key = canMake(asked) ? asked : (Object.keys(ENGINE_ADVICE).find(canMake) ?? asked)
    const advice = ENGINE_ADVICE[key] ?? ENGINE_ADVICE.personalized!
    const instead = key !== asked && detectEngineKey(text) ? `${ENGINE_ADVICE[asked]!.label} isn’t available on this store’s package now. ` : ''
    const where = page ? `your ${page} page` : 'your store'
    const alternates = Object.entries(ENGINE_ADVICE)
      .filter(([k]) => k !== key && canMake(k))
      .slice(0, 2)

    pending.value = { intent: 'engine', slot: 'type', context: { page: page ?? '' } }

    return {
      intent: 'engine',
      reply: `${instead}For ${where} I’d start with ${advice.label}: ${advice.why}. Show 4–10 products${key === 'popular' ? '' : ', fall back to Popular Products for first-time visitors,'} and exclude low-stock items.`,
      speech: `I’d go with ${advice.label} for ${where}.`,
      cards: [{ type: 'engine', props: { engine: key, label: advice.label } }],
      quickReplies: alternates.map(([, alt]) => ({
        label: `What about ${alt.label}?`,
        value: `What about ${alt.label}?`,
        icon: alt.icon,
      })),
      pending: pending.value,
      steps: INTENT_STEPS.engine,
    }
  }

  /** The journey wizard on the template of this goal. */
  const journeyWizard = (goal: string) => ({ name: 'CreateJourney', params: { accountId: currentAccountId() }, query: { ai: '1', goal } })

  function buildJourneyDraftIntent(text: string, context: Record<string, string>): DvIntentResult {
    if (refusal('CreateJourney')) return placeAnswer(['marketing/automation/journeys'])
    const goal = detectJourneyGoal(text) ?? (context.goal as JourneyGoal | undefined) ?? null
    const template = goal ? templateById[goal] : undefined

    if (!goal || !template) {
      pending.value = { intent: 'journey', slot: 'goal', context: {} }
      const theme = journeyTheme(text)
      const none = theme ? `I don’t have a template for “${theme}”. Pick one of these to start from, or build your own from scratch in Journeys.` : null
      return {
        intent: 'journey',
        reply: none ?? 'With pleasure. What should the journey do?',
        speech: none ?? 'Happy to draft that journey. What should it do?',
        cards: [],
        quickReplies: goalOptions.slice(0, theme ? goalOptions.length : 4).map(g => ({ label: g.label, value: g.label, icon: g.icon })),
        pending: pending.value,
      }
    }

    // Describe the template the wizard really opens (`?goal=` lands on the template of that id) — not a
    // generated draft the wizard never sees, which is what this used to summarise and then call "pre-filled".
    // The count the wizard's Setup step asks content for (a template's graph can hold more send nodes than that).
    const emails = templateSetupById[goal]?.emails.length ?? 0
    const choose = emails ? `the list and the content for ${emails} ${emails === 1 ? 'email' : 'emails'}` : 'the list and the content'
    // What the request asked for that the template does not have.
    const wanted = emailsAsked(text)
    const differs = [
      wanted && emails && wanted !== emails ? `It has ${emails} ${emails === 1 ? 'email' : 'emails'}, not ${wanted}: change that in the builder.` : '',
      /\b(?:sms|text messages?)\b/i.test(text) ? 'It sends emails: add text messages in the builder.' : '',
    ].filter(Boolean).join(' ')
    pending.value = { intent: 'journey', slot: 'open', context: { goal } }

    return {
      intent: 'journey',
      reply: `The ${template.name} template ${differs ? `is the closest. ${differs}` : 'fits that.'} In the wizard you name it and choose ${choose}. Nothing is created until you finish.`,
      speech: `The ${template.name} journey ${differs ? `is the closest. ${differs}` : 'fits that.'} Want me to open the journey wizard?`,
      cards: [{ type: 'journey', props: { goal } }],
      // The card has the way into the wizard, and "yes" opens it too.
      quickReplies: [
        { label: 'Different goal', value: 'Draft a different journey', icon: 'refresh-ccw' },
      ],
      pending: pending.value,
      steps: INTENT_STEPS.journey,
    }
  }

  /** Acknowledge a "no" to an open offer without starting anything. */
  function acknowledgeDecline(slot: PendingSlot): DvIntentResult {
    const reply = slot.intent === 'journey' && slot.slot === 'open'
      ? 'No problem — I won’t open the wizard.'
      : slot.intent === 'journey'
        ? 'No problem. Tell me what the journey should do whenever you’re ready.'
        : slot.intent === 'segment' ? 'No problem. Tell me who the segment is for whenever you’re ready.'
        : slot.intent === 'job' ? 'No problem. Nothing was changed.'
        : 'No problem — ask me about recommendation engines any time.'
    return { intent: slot.intent, reply, speech: reply, cards: [], quickReplies: chips(), pending: null }
  }

  /**
   * A reply that answers (or declines) the open clarification. Anything else releases the
   * slot and returns null — the old code treated the NEXT message as the answer, so one
   * engine question turned every later prompt into engine advice.
   */
  function resolvePending(text: string): DvIntentResult | null {
    const slot = pending.value
    if (!slot) return null
    const verdict = slotVerdict(slot, text)
    pending.value = null
    if (verdict === 'unrelated') return null
    if (verdict === 'decline') return acknowledgeDecline(slot)
    if (slot.intent === 'engine') return buildEngineAdvice(text, slot.context)
    if (slot.intent === 'segment') return buildSegment(text)
    if (slot.intent === 'job') {
      const said = slot.context.said ?? ''
      // What is asked next (a date after the discount) is asked about both together.
      const waiting = jobAsked(said, new Date()) ?? maybeJobAsked(said)
      const answer = waiting && isGoods(waiting) ? jobs.withNames(text) : text
      return doJob(slot.slot === 'off' ? `${said} ${text}` : said, answerJob(said, slot.slot, answer, new Date(), slot.context.of?.split('|')))
    }
    if (slot.intent === 'journey' && slot.slot === 'goal') return buildJourneyDraftIntent(text, {})
    if (slot.intent === 'journey' && slot.slot === 'open') {
      if (refusal('CreateJourney')) return placeAnswer(['marketing/automation/journeys'])
      const goal = (slot.context.goal as JourneyGoal) ?? 'welcome'
      const templateName = templateById[goal]?.name
      void router.push(journeyWizard(goal)).then(() => useCopilotStore().makeWay())
      return {
        intent: 'journey',
        reply: `Opening the journey wizard${templateName ? ` on the ${templateName} template` : ''} — nothing is created until you finish setup.`,
        speech: 'Opening the journey wizard.',
        cards: [],
        pending: null,
      }
    }
    return null
  }

  /** True when `text` answers an open clarification; otherwise the slot is released and the message routes normally. */
  function claimsPendingSlot(text: string): boolean {
    const slot = pending.value
    if (!slot) return false
    if (slotVerdict(slot, text.trim()) === 'unrelated') {
      pending.value = null
      return false
    }
    return true
  }

  /**
   * Nothing can be counted: a new account, or a person who sees neither orders nor tickets. It is never told that all is
   * clear: the next step of the setup comes first, or what there is to see instead.
   */
  function nothingToCount(): DvIntentResult {
    const plg = usePlgStore()
    const guide = useOnboardingStore()
    const next = plg.hasExplicitState && !plg.isExpired && !guide.allResolved ? guide.taskById(guide.nextTaskId) : null
    const result = (reply: string, cards: DvCardDescriptor[]): DvIntentResult =>
      ({ intent: 'job', reply, speech: reply, steps: INTENT_STEPS.job, cards, quickReplies: advisorFollowUps('What needs my attention today?', asks.can.value)?.map((ask) => ({ label: ask, value: ask })) ?? chips(), pending: null })
    if (next) {
      return result(`There are no orders or tickets yet, so your setup comes first. Next is “${next.title}”, about ${next.minutes} ${next.minutes === 1 ? 'minute' : 'minutes'}.`, [{ type: 'job', props: {
        title: 'Get started', subtitle: `${guide.doneCount} of ${guide.totalCount} steps done`,
        rows: [{ label: 'Next', value: next.title }, { label: 'Takes', value: `About ${next.minutes} min` }],
        button: { label: 'Open Get started', does: 'open', act: { kind: 'open-page', routeName: 'GetStarted' } }, state: 'open',
      } }])
    }
    const none = 'I count orders, returns, payments, stock and tickets, and there are none for you to see in this account.'
    const page = placeById('marketing/campaigns/email-campaigns')
    const rbac = useRbacStore()
    if (!page || placeRef(page).locked || !rbac.effectivePermissions(rbac.currentUserId).has('marketing.campaigns.view')) return result(none, [])
    const { campaigns } = useCampaignsStore()
    const [drafts, scheduled] = ['Draft', 'Scheduled'].map((status) => campaigns.filter((campaign) => campaign.status === status).length) as [number, number]
    const are = (count: number, what: string) => `${count.toLocaleString('en-US')} ${count === 1 ? 'is' : 'are'} ${what}`
    return result(`${none} Of your email campaigns, ${are(drafts, 'still a draft').replace('are still a draft', 'are still drafts')} and ${are(scheduled, 'scheduled')}.`, [placeCard([page])])
  }

  /** What is waiting in the shop, counted by the app: the words say where to begin, the card lists every count. */
  function todayResult(): DvIntentResult {
    if (!today.counts.value) return nothingToCount()
    const oldest = today.oldestToSend.value
    const answer = todayAnswer(today.rows.value, oldest && oldest < isoDate(new Date()) ? shortDate(parseLocalDateKey(oldest)) : null)
    return {
      intent: 'job', ...answer, steps: INTENT_STEPS.job, pending: null,
      cards: today.rows.value.length ? [{ type: 'today', props: { rows: today.rows.value } }] : [],
      quickReplies: advisorFollowUps('What needs my attention today?', asks.can.value)?.map((ask) => ({ label: ask, value: ask })) ?? chips(),
    }
  }
  /**
   * "Hide the sidebar", "how much is that?": read as a job only because the shop could have a product called that, and it
   * has none. And a job for sure, with more in the product's name than a name: the advisor may have better words for it.
   */
  function forAdvisor(text: string, wasAsked = false): boolean {
    // "In Spanish", "with emojis": the words are the advisor's to find. When it had none, the card says what is missing.
    if (asksForStyle(text)) return !wasAsked
    const ask = jobAsked(text, new Date())
    if (ask) return isGoods(ask) && !refusal(PAGE_OF_JOB[ask.job]?.[0] ?? 'Products') && jobs.isMisread(ask)
    const maybe = maybeJobsAsked(text)
    return maybe.length > 0 && !maybe.some(jobs.fits)
  }
  /** "… in Spanish", "a sympathetic reply": words somebody has to find. */
  function asksForStyle(text: string): boolean {
    const ask = jobAsked(text, new Date())
    // "Tell him he can have 5%": said about the customer, and to be written to them.
    if (ask?.job === 'reply-ticket' && ask.isAbout) return true
    return (ask?.job === 'new-text' || ask?.job === 'reply-ticket') && !!ask.style && !ask.message
  }
  function hasWords(text: string): boolean {
    const ask = jobAsked(text, new Date())
    return !!ask && 'message' in ask && !!ask.message && !(ask.job === 'reply-ticket' && ask.isAbout)
  }
  /** "Resume the spring collection campaign", and there is one called that. */
  function resumesOneHere(text: string): boolean {
    const ask = jobAsked(text, new Date())
    return ask?.job === 'resume-campaign' && ask.which.length > 0 && jobs.fits(ask)
  }
  /** What the page on screen is about, as an answer about it would say it. */
  function pageAbout(): string | null {
    const { name, params } = router.currentRoute.value
    const contract = name === 'SubscriptionDetail' ? records.subscriptions.value.find(({ id }) => id === params.subscriptionId) : undefined
    return contract ? `Show subscription ${contract.number}` : null
  }
  /** Whether it can only be a job, whatever the advisor makes of it. */
  const isSurelyJob = (text: string): boolean => !!jobAsked(text, new Date())

  /** A job in the account: found, or prepared for the merchant to confirm (src/composables/useDaVinciJobs.ts). */
  function doJob(text: string, ask = jobAsked(text, new Date()) ?? maybeJobsAsked(text).find(jobs.fits) ?? maybeJobAsked(text)): DvIntentResult {
    if (!ask) return buildFallback()
    if (ask.job === 'today') return todayResult()
    const [route, page] = PAGE_OF_JOB[ask.job] ?? ['SalesOrders', 'commerce/orders/sales-orders']
    // The ticket pages open in every plan that has not ended; whether tickets are in it, the menu knows.
    if (refusal(route) || (isTicketAsk(ask) && placeRef(placeById(page)!).locked)) {
      const closed = placeAnswer([page])
      const here = (words: string) => words.replace('so I can’t open it for you', `so I can’t ${CANNOT[ask.job] ?? 'work on orders'} here`)
      return { ...closed, reply: here(closed.reply), speech: here(closed.speech ?? closed.reply) }
    }
    return { steps: INTENT_STEPS.job, ...jobs.prepare(ask, text) }
  }

  function handle(text: string): DvIntentResult {
    const trimmed = text.trim()
    const answered = resolvePending(trimmed)
    if (answered) return answered

    switch (classifyIntent(trimmed)) {
      case 'campaign':
        return startCampaignDiscovery(trimmed)
      case 'product':
        return buildProduct(trimmed)
      case 'revenue':
        return buildRevenue(trimmed)
      case 'segment':
        return buildSegment(trimmed)
      case 'engine':
        return buildEngineAdvice(trimmed, {})
      case 'journey':
        return buildJourneyDraftIntent(trimmed, {})
      default:
        return buildFallback()
    }
  }

  /**
   * Async variant of `handle`. The multi-turn `pending` slot and the four known
   * intents (campaign / product / revenue / segment) resolve instantly and
   * identically to `handle`. Only open-ended (fallback) input is routed to Gemini
   * Flash for a smart reply, degrading to the canned `buildFallback()` when Gemini
   * is unavailable (no key / network / provider error).
   */
  async function answer(
    text: string,
    opts: { history?: GeminiTurn[]; context?: string; signal?: AbortSignal; isJob?: boolean } = {},
  ): Promise<DvIntentResult> {
    const trimmed = text.trim()

    // Deterministic flows stay byte-for-byte: a pending clarification or any known
    // intent goes straight through the existing synchronous handler. A job the advisor has to help with is
    // neither: "a funny text for my lapsed customers" asks for no segment.
    if (!opts.isJob && (claimsPendingSlot(trimmed) || classifyIntent(trimmed) !== 'fallback')) {
      return handle(text)
    }

    const result = await askGeminiResult(trimmed, opts.history ?? [], {
      context: opts.context,
      signal: opts.signal,
      // The pages it may name when asked where something is done: checked again here before a button is shown.
      places: PLACES.map(({ id, label }) => ({ id, label })),
    })
    if (!result.ok) return buildFallback(result.failure, trimmed)
    const smart = result.reply
    // The page it means is offered when the merchant asked where something is, or when the answer sends them
    // there by name. Otherwise the model still tends to give one, and a button nobody expects is noise.
    const meant = smart.placeId ? placeById(smart.placeId) : undefined
    const named = meant && (asksTheWay(trimmed) || smart.reply.includes(meant.label)) ? meant : undefined
    // What needs doing today, and what sells best, are shown as the shop's own rows instead of a takeaway in words.
    const own = shopCard(trimmed)
    // The takeaway's button is named after the page it opens, and is there only when the account can open it.
    const at = smart.card?.placeId && !named ? placeById(smart.card.placeId) : undefined
    const opens = at && !placeRef(at).locked ? at : undefined

    return {
      intent: 'fallback',
      reply: smart.reply,
      speech: smart.speech,
      request: smart.request,
      steps: INTENT_STEPS.fallback,
      cards: own ? [own]
        : smart.card && onlyRepeats(smart.reply, smart.card) ? (named ?? opens ? [placeCard([(named ?? opens)!])] : [])
        : smart.card
        ? [
            {
              type: 'insight',
              props: {
                headline: smart.card.headline,
                description: smart.card.description,
                severity: smart.card.severity ?? 'info',
                icon: 'sparkles',
                actionLabel: opens && `Open ${opens.label}`,
                placeId: opens?.id,
              },
            },
            ...(named ? [placeCard([named])] : []),
          ]
        : named ? [placeCard([named])] : [],
      quickReplies: advisorFollowUps(trimmed, asks.can.value)?.map((ask) => ({ label: ask, value: ask })) ?? chips(),
      pending: null,
    }
  }

  /** The card a question about the shop is shown with, whatever words the advisor finds for it. */
  function shopCard(text: string): DvCardDescriptor | null {
    const sellers = asksForTopSellers(text) ? jobs.topSellers() : null
    return sellers && { type: 'job', props: sellers }
  }

  // ── The way to a page, and guided tours ───────────────────────────────────
  // Both are answered here, without the advisor: the places are src/davinci/places.ts, the
  // tours src/tour/tour.ts, and what this account may open is the router's own rule.

  function placeRef(place: Place): DvPlaceRef {
    const access = routeAccess(router, accounts, place.to(currentAccountId()), place.needs)
    const tour = place.tour && access.open ? tourRef(tourFor(place.tour)) : null
    return {
      id: place.id,
      label: place.label,
      trail: place.trail,
      about: place.about,
      locked: !access.open,
      missing: access.open ? undefined : cloudsNamed(access.missing),
      tour: tour && !tour.locked ? { id: tour.id, name: tour.name } : undefined,
    }
  }

  function placeCard(places: Place[]): DvCardDescriptor {
    return { type: 'place', props: { places: places.map(placeRef) } }
  }

  /**
   * A tour is locked when the account it runs in cannot open one of its pages: the first such page
   * says what it needs. A tour of a demo store runs in that store's own account, as the tour itself
   * goes there (src/stores/useDemoTour.ts); a tour of the admin alone runs in the account in use.
   */
  function tourRef(tour: Tour): DvTourRef {
    // A tour that signs up an account of its own is open whatever this one has.
    if (tour.sampleTrial) return { id: tour.id, name: tour.name, steps: tour.steps.length, pitch: tour.pitch, locked: false }
    const storeAccountId = tour.channelId ? useSalesChannelsStore().channels.find((channel) => channel.id === tour.channelId)?.accountId : undefined
    const storeAccount = accounts.accounts.find((account) => account.id === storeAccountId)
    const accountId = storeAccount?.id ?? currentAccountId()
    const subscriptions: Subscriptions = storeAccount
      ? {
          hasSubscription: (key) => storeAccount.subscriptions.includes(key),
          hasAnySubscription: (keys) => keys.some((key) => storeAccount.subscriptions.includes(key)),
        }
      : accounts
    let missing: SubscriptionKey[] | null = null
    for (const step of tour.steps) {
      const params = { accountId, ...(step.side === 'Storefront' && tour.channelId ? { channelId: tour.channelId } : {}), ...step.to.params }
      const access = routeAccess(router, subscriptions, { name: step.to.name, params, query: step.to.query })
      if (!access.open) {
        missing = access.missing
        break
      }
    }
    return {
      id: tour.id,
      name: tour.name,
      steps: tour.steps.length,
      pitch: tour.line,
      locked: !!missing,
      missing: missing?.length ? cloudsNamed(missing) : undefined,
    }
  }

  /** "Profit is under Analytics." A page with no menu above it is in the side menu itself. */
  function whereLine(place: DvPlaceRef): string {
    const above = place.trail.split(' › ').slice(0, -1)
    if (above[0] === 'Account menu') return `${place.label} is in the menu under your name, at the top right.`
    if (above[0] === 'Help menu') return `${place.label} is in the ? menu, at the top right.`
    // "Products is under Products" says nothing: a page named like its module is the module's own.
    return above.length && above.join(' › ') !== place.label ? `${place.label} is under ${above.join(' › ')}.` : `${place.label} is in the side menu.`
  }

  /** A trial that is over closed it, and the data is still there: said so, not that the account never had it. */
  const trialOver = (closed: string): string => `Your trial has ended, so ${closed}. Your data is kept: choose a plan to open it again.`

  const notInPlan = (label: string, missing: string | undefined): string =>
    accounts.trialEnded && missing ? trialOver(`${label} is closed for now`)
    : missing
      ? `${label} is part of ${missing}, which this account does not have, so I can’t open it for you.`
      : `${label} is not available in this account, so I can’t open it for you.`

  /** What is said aloud: the trail's arrows are not words. */
  const spoken = (text: string): string => text.replace(/ › /g, ', ')

  /** The answer to "take me to…": the page (or the two that fit), what it is for, and a card to open it. */
  function placeAnswer(ids: string[], first = ''): DvIntentResult {
    const places = ids.map((id) => placeById(id)).filter((place): place is Place => !!place)
    if (!places.length) return buildFallback()
    const refs = places.map(placeRef)
    const [only] = refs
    const closed = refs.filter((ref) => ref.locked)
    // The page on screen: said, and no button that would do nothing. (Behind a drawer that covers it, the button shows it.)
    const here = refs.length === 1 && !only!.locked && !useCopilotStore().overlays && isHere(places[0]!)
    const names = listed(refs.map((ref) => ref.label))
    /** A page that is an offer of its own says so in its own words. */
    const invite = ids[0] === STORE_MAKER_PLACE && !useStoreMakerStore().canMake(currentAccountId()) ? NO_STORE_TO_MAKE : places[0]!.invite
    const way = refs.length > 1
      ? closed.length === refs.length ? notInPlan(names, closed[0]!.missing).replace(' is part of', ' are part of').replace(' is closed', ' are closed') : `${names}: open the one you want.`
      : here ? `You are on ${only!.label} now. ${only!.about}`
        : only!.locked ? notInPlan(only!.label, only!.missing)
          : invite ?? `${whereLine(only!)} ${only!.about}`
    // On screen the card names the page and where it is; aloud, the words have to.
    const shown = refs.length > 1 ? (closed.length === refs.length ? way : 'Either of these fits. Open the one you want.') : here || only!.locked ? way : invite ?? only!.about
    const [reply, said] = [shown, way].map((words) => (first ? `${first} ${words}` : words)) as [string, string]
    const cards: DvCardDescriptor[] = here ? [] : [{ type: 'place', props: { places: refs } }]
    if (closed.length && accounts.trialEnded) cards.push(plansCard())
    return { intent: 'fallback', reply, speech: spoken(said), cards, pending: null }
  }

  const listed = (names: string[]): string => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] ?? '')

  /** Whether a place is the page on screen. */
  function isHere(place: Place): boolean {
    const target = router.resolve(place.to(currentAccountId()))
    return target.path === router.currentRoute.value.path && Object.entries(target.query).every(([key, value]) => router.currentRoute.value.query[key] === value)
  }

  const plansCard = (): DvCardDescriptor => ({
    type: 'insight',
    props: { headline: 'Choose a plan', description: 'Everything you set up during the trial is still there.', severity: 'info', icon: 'credit-card', actionLabel: 'See plans', routeName: 'Plans' },
  })

  const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven']

  /** A tour of a sample store runs in that store's own account: said before it moves there. */
  function tourAccount(id: TourId): string {
    const { channelId } = tourFor(id)
    const owner = channelId && useSalesChannelsStore().channels.find((channel) => channel.id === channelId)?.accountId
    const account = owner && owner !== currentAccountId() ? accounts.accounts.find((entry) => entry.id === owner) : undefined
    return account ? ` It runs in the sample account ${account.name}, so you will see that account until you switch back.` : ''
  }

  /** The answer to "show me around" (every tour) or "how does … work?" (the one that covers it). */
  function tourAnswer(id: TourId | null): DvIntentResult {
    const tours = (id ? [tourFor(id)] : allTours()).map(tourRef)
    const [only] = tours
    const reply = id
      ? only!.locked ? notInPlan(`The ${only!.name}`, only!.missing) : `I can take you through it, page by page: ${only!.steps} steps.${tourAccount(id)}`
      : `Here are ${NUMBER_WORDS[tours.length] ?? tours.length} tours. Pick one and I will lead you through it, page by page.`
    return { intent: 'fallback', reply, speech: reply, cards: [{ type: 'tours', props: { tours } }], pending: null }
  }

  /** Why a page of this account does not open, as a toast; null when it does. */
  function refusal(routeName: string): DaVinciToastInput | null {
    const access = routeAccess(router, accounts, { name: routeName, params: { accountId: currentAccountId() } })
    return access.open ? null : { tone: 'warning', title: 'That page is not in this account’s plan', sub: access.missing.length ? `It is part of ${cloudsNamed(access.missing)}.` : undefined }
  }

  /**
   * Where a card's button leads, when it leads to a page: the page and the line Da Vinci says on
   * arrival, or why this account cannot open it. `null` for a button that opens no page.
   */
  function cardDestination(card: DvCardDescriptor, action: string): { to: RouteLocationRaw; line: string; /** True on arrival, and no more once the page has been used. */ onArrival?: true; prompt?: string } | { refused: DaVinciToastInput } | null {
    const accountId = currentAccountId()
    if (card.type === 'job') {
      const act = action.startsWith('job:') ? (JSON.parse(action.slice('job:'.length)) as JobAct) : null
      if (act?.kind === 'open-page') return { to: jobs.open(act), ...(act.query?.start ? { line: 'Check it here, then confirm. Nothing has changed yet.', onArrival: true as const } : { line: 'Here it is.' }) }
      if (act?.kind === 'open-invite') {
        // Sent since the card was made: the form would send it again.
        const known = act.emails.filter((email) => useRbacStore().users.some((user) => user.email.toLowerCase() === email))
        if (known.length === act.emails.length) return { refused: { tone: 'warning', title: `${known.join(', ')} ${known.length === 1 ? 'is' : 'are'} in this account already`, sub: 'You see them in Settings › Users.' } }
        return { to: jobs.open({ ...act, emails: act.emails.filter((email) => !known.includes(email)) }), line: 'Check it here, then send it. Nothing has been sent yet.', onArrival: true }
      }
      if (act?.kind !== 'open-order') return null
      return { to: jobs.open(act), ...(act.start ? { line: 'Check it here, then confirm. Nothing has changed yet.', onArrival: true as const } : { line: 'Here is the order.' }) }
    }
    if (card.type === 'journey') {
      const refused = refusal('CreateJourney')
      // The button answers "Shall I open it?": a later "no" is not about the wizard any more.
      if (!refused && pending.value?.intent === 'journey') pending.value = null
      const name = templateById[card.props.goal]?.name
      return refused ? { refused } : { to: journeyWizard(card.props.goal), line: `Here is the journey wizard${name ? `, on the ${name} template` : ''}. Nothing is created until you finish.` }
    }
    if (card.type === 'insight' && card.props.newProduct) {
      const refused = refusal('Products')
      return refused ? { refused } : { to: { name: 'Products', params: { accountId } }, line: '', prompt: card.props.newProduct }
    }
    const placeId = (card.type === 'place' || card.type === 'today') && action.startsWith('open:') ? action.slice('open:'.length) : card.type === 'insight' ? card.props.placeId : undefined
    if (placeId) {
      // A row of today's card says which of the page's rows it counted: "commerce/orders/sales-orders?show=returns".
      const [id = '', query] = placeId.split('?')
      const place = placeById(id)
      if (!place) return null
      const page = place.to(accountId)
      const to = query ? `${router.resolve(page).path}?${query}` : page
      const access = routeAccess(router, accounts, to, place.needs)
      if (!access.open) return { refused: { tone: 'warning', title: `${place.label} is not in this account’s plan`, sub: access.missing.length ? `It is part of ${cloudsNamed(access.missing)}.` : undefined } }
      return { to, line: `This is ${place.label}. ${place.about}` }
    }
    if (card.type === 'insight' && card.props.routeName) {
      const to = { name: card.props.routeName, params: { accountId } }
      const refused = refusal(card.props.routeName)
      if (refused) return { refused }
      return { to, line: 'Here it is. I’m still with you if you need anything else.' }
    }
    return null
  }

  /** Starts a guided tour from a card: offered afresh, then straight to its first step. */
  function startTour(id: string): boolean {
    const tour = allTours().find((entry) => entry.id === id)
    if (!tour || tourRef(tour).locked) return false
    useDemoTourStore().offer(tour.id)
    void useDemoTourNav(router).start()
    return true
  }

  function reset() {
    pending.value = null
  }

  /** Whether the text really reached the clipboard — browsers refuse it without permission or focus. */
  async function copyText(text: string): Promise<boolean> {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return false
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      return false
    }
  }

  /**
   * Performs a card action for real and returns the toast that says what happened — or null when the
   * action changed nothing worth announcing. One shared implementation for the drawer and the
   * full-page experience: the hosts used to answer "Save segment" with a "Segment saved" toast and
   * write nothing, while the disclosure promised Da Vinci "won't change your account on its own".
   * Saving a segment records `savedSegmentId` on the card, so the message keeps showing "Saved".
   */
  async function performCardAction(card: DvCardDescriptor, action: string): Promise<DaVinciToastInput | null> {
    const accountId = currentAccountId()
    if (card.type === 'job' && (action === 'confirm' || action === 'undo')) {
      // The card can be older than the plan.
      const page = card.props.button && PAGE_OF_ACT[card.props.button.act.kind]
      const closed = page ? refusal(page) : null
      if (closed) return { ...closed, title: accounts.trialEnded ? 'Your trial has ended' : closed.title, sub: accounts.trialEnded ? 'Nothing was changed. Choose a plan to go on.' : 'Nothing was changed.' }
      return action === 'confirm' ? jobs.confirm(card.props) : jobs.undo(card.props)
    }
    if (card.type === 'segment') {
      const openSegments = () => {
        void router.push({ name: 'Segments', params: { accountId } }).then(() => useCopilotStore().makeWay())
      }
      if (action === 'save') {
        // Saving the same card twice — or a segment the account already has — must not add a duplicate.
        const { model } = card.props
        const named = (name: string) => contacts.segments.find((segment) => segment.name.toLowerCase() === name.toLowerCase())
        const taken = named(card.props.name)
        // The same name on other rules is another segment: it gets a number, not the first one's place.
        const differs = !!(taken?.nextGen && model && !sameRules(taken.nextGen, model))
        const existing = differs ? undefined : taken
        if (existing) {
          card.props.savedSegmentId = existing.id
          return {
            tone: 'info',
            title: `"${existing.name}" is already in your segments`,
            sub: 'I didn’t add a second copy.',
            action: 'Open segments',
            onAction: openSegments,
          }
        }
        let name = card.props.name
        for (let n = 2; named(name); n++) name = `${card.props.name} (${n})`
        const segment = contacts.addSegment({
          name,
          description: model ? describeModel(model) : card.props.rules.join(' · '),
          count: card.props.estimatedSize,
          type: 'Dynamic',
          status: 'Active',
          ...(model ? { matchLogic: 'all' as const, nextGen: model } : {}),
        })
        card.props.name = name
        card.props.savedSegmentId = segment.id
        return {
          title: `Segment "${segment.name}" created`,
          sub: 'It refreshes daily. Nothing has been sent to it.',
          action: 'Open segments',
          onAction: openSegments,
        }
      }
      if (action === 'open') {
        openSegments()
        return null
      }
    }
    if ((card.type === 'place' || card.type === 'tours') && action.startsWith('tour:')) {
      return startTour(action.slice('tour:'.length)) ? null : { tone: 'warning', title: 'That tour is not in this account’s plan' }
    }
    // A page: only one this account may open (the router would turn it away after the fact).
    const destination = cardDestination(card, action)
    if (destination) {
      if ('refused' in destination) return destination.refused
      const { prompt } = destination
      const copilot = useCopilotStore()
      void router.push(destination.to).then(() => {
        if (prompt) copilot.openWithPrompt(prompt)
        else copilot.makeWay() // on a phone Da Vinci lies over the page: the page asked for is what is shown
      })
      if (card.type !== 'insight' || !card.props.routeName) return null
      return { title: `Opening ${card.props.routeName.replace(/([a-z0-9])([A-Z])/g, '$1 $2')}` }
    }
    if (card.type === 'content' && (action === 'copy' || action === 'use')) {
      const copied = await copyText(card.props.content)
      if (action === 'copy') {
        return copied
          ? { title: 'Copied to clipboard' }
          : { tone: 'warning', title: 'Couldn’t copy the draft', sub: 'Your browser blocked clipboard access — select the text to copy it yourself.' }
      }
      const isProduct = card.props.type === 'product'
      const where = isProduct ? 'the product editor' : 'email content'
      const productId = card.props.productId
      const refused = refusal(!isProduct ? 'EmailContent' : 'ProductNew')
      if (refused) return copied ? { ...refused, title: `Copied. ${refused.title}` } : refused
      const open = () => {
        // A draft for a product already in the catalogue opens that product, not a blank new one.
        void router.push(
          !isProduct ? { name: 'EmailContent', params: { accountId }, query: { source: 'davinci' } }
            : productId != null ? { name: 'ProductEdit', params: { accountId, productId: String(productId) }, query: { source: 'davinci' } }
              : { name: 'ProductNew', params: { accountId }, query: { source: 'davinci' } },
        )
      }
      // Without the clipboard the draft can't travel — stay put and say so, rather than open an empty editor.
      if (!copied) {
        return {
          tone: 'warning',
          title: 'Couldn’t copy the draft',
          sub: 'Your browser blocked clipboard access. Copy it from the chat, then open the editor.',
          action: `Open ${where}`,
          onAction: open,
        }
      }
      open()
      return { title: `Copied — opening ${where}`, sub: 'Paste the draft where you want it. Nothing is saved until you do.' }
    }
    return null
  }

  /** A chart asked for in an account someone signed up for: its dashboard draws none, so what there is to say instead. */
  function noCharts(): DvIntentResult {
    if (accounts.trialEnded) return buildRevenue('Revenue')
    if (nothingSold()) {
      const reply = 'Charts come with your sales. Until then your dashboard counts your products, orders, sales and contacts.'
      return { ...placeAnswer(['dashboards/home']), reply, speech: reply }
    }
    const reply = 'Your dashboard has no charts yet. Ask me for revenue over any dates and I’ll draw it here.'
    return { intent: 'revenue', reply, speech: reply, cards: [], pending: null, quickReplies: [{ label: 'Revenue this month', value: 'Revenue this month', icon: 'trending-up' }] }
  }

  return {
    pending,
    noCharts,
    classify: classifyIntent,
    claimsPendingSlot,
    offline: () => buildFallback('offline'),
    handle,
    doJob,
    answerAtCard: jobs.answerAtCard,
    forAdvisor,
    asksForStyle,
    pageAbout,
    hasWords,
    isSurelyJob,
    isProduct: jobs.isProduct,
    isWaiting: jobs.isWaiting,
    resumesOneHere,
    withNames: jobs.withNames,
    inOwnWords: jobs.inOwnWords,
    placeAnswer,
    productHandOver,
    tourAnswer,
    refusal,
    cardDestination,
    performCardAction,
    answer,
    reset,
  }
}
