// Which lane answers a prompt: a dashboard widget draft, one of Da Vinci's canned
// intents, the way to a page, a guided tour, or the Gemini advisor. Pure — unit-tested
// under `node --test` (tests/davinci/routing.test.ts).
//
// The rule the old code broke: an explicit chart request ("Create a revenue by channel
// widget") must never lose to a keyword intent (the revenue card), and a question
// ("Explain this chart", "How can I increase sales?") must reach the advisor rather
// than be pattern-matched into a canned card.

import type { DashboardMetricDescriptor } from '../stores/dashboards/metricCatalog.ts'
import type { DashboardDatePreset } from '../stores/dashboards/types.ts'
import { namesProductKind } from '../composables/useCatalogGenerator.ts'
import { MONTH } from '../segments/describedDates.ts'
import type { TourId } from '../tour/tour.ts'
import { isSignOff } from './phrases.ts'
import { moneyAsked } from './moneyAsked.ts'
import { STORE_MAKER_PLACE, matchPlaces, placesAsked } from './places.ts'
import { jobAsked, maybeJobAsked, type JobAsk } from './jobs/ask.ts'
import { sendAsked, type OneCampaignAsk } from './jobs/campaigns.ts'
import { marketingAsked } from './jobs/marketing.ts'
import { isGoods } from './jobs/goods.ts'
import { NAMES_DATES, namesPeriod, withoutDates } from './revenuePeriod.ts'
import { RANKS, beyondTotal } from './figureScope.ts'
import { asksForStore, asksTheWay, tourAsked } from './wayfinding.ts'
import { namesOnlyMetric, normalizePrompt, parseWidgetRequest, resolveWidgetRequest, type WidgetResolution } from './widgetRequest.ts'

export type DvIntentKind = 'campaign' | 'product' | 'revenue' | 'segment' | 'engine' | 'journey' | 'job' | 'fallback'

// ── Question shapes ──────────────────────────────────────────────────────────

const QUESTION_LEAD = /^(?:what|what's|whats|which|why|how|how's|hows|who|when|where|is|are|do|does|did|can|could|should|would|will|was|were)\b/
const POLITE_REQUEST = /^(?:can|could|would|will) (?:you|u)\b|^please\b/
/** "Hey Da Vinci, can you create a campaign?" — the greeting and the name are not part of the request. */
const GREETING = /^(?:(?:hey|hi|hello|ok|okay|um|so|well)\b[,.!]?\s+)*(?:da ?vinci\b[,:!]?\s+)?/
/**
 * "What needs my attention?", "How do I…?" — wants an answer, not an action. Any casing ("How many carts were
 * abandoned" typed or dictated has no "?" and a capital), and a greeting in front doesn't hide a polite request.
 */
export const isQuestion = (text: string): boolean => {
  const t = normalizePrompt(text).replace(GREETING, '')
  return (/\?\s*$/.test(t) || QUESTION_LEAD.test(t)) && !POLITE_REQUEST.test(t)
}

const HOW_TO = /^(?:how (?:do|can|should|would|could|to)\b|what(?:'s| is| are) (?:the )?(?:best|right|ideal|good|recommended)\b|when (?:should|is the best)\b|is it (?:ok|okay|good|worth|possible)\b|should (?:i|we)\b|can i\b|could i\b)/
const isHowTo = (t: string): boolean => HOW_TO.test(t)

const EXPLAIN_LEAD = /^(?:please |can you |could you )?(?:explain|summari[sz]e|interpret|describe|analy[sz]e|walk me through|break down|recap)\b/
const ASK_LEAD = /^(?:why|which|what|what's|how|how's|should|is|are|does|do|where|when)\b/
const WIDGET_NOUN = /\b(?:charts?|graphs?|plots?|widgets?|visuali[sz]ations?|tiles?|kpis?|metrics?|dashboards?|tables?|heat ?maps?|gauges?|funnels?|donuts?|pies?|trends?|numbers?|figures?|reports?)\b/
const MAKE_VERB = /\b(?:add|create|make|build|draft|put|pin|plot|visuali[sz]e|show me)\b/

/** "Explain this chart", "Which KPI should I focus on?" — talk ABOUT the data, don't draw more of it. */
export function isExplainQuestion(t: string): boolean {
  return EXPLAIN_LEAD.test(t) || (ASK_LEAD.test(t) && WIDGET_NOUN.test(t) && !MAKE_VERB.test(t))
}

/**
 * A quoted span that a cue marks as a merchant-authored NAME — `journey "Weekly Sales Report"`, `theme "Black
 * Friday Chart"`, `called "Win-back"`, `"Weekly Deals" journey` — is not part of the request: the journey and
 * theme builders' hand-offs quote theirs. Any other quote stays: `Send "Summer Newsletter" to VIP customers`
 * is a brief, and the newsletter in it is the thing to send.
 */
const NAME_CUE = '(?:journeys?|themes?|segments?|lists?|flows?|series|sequences?|templates?|dashboards?|widgets?|stores?|storefronts?|automations?|campaigns?|called|named|titled)'
const NAMED_AFTER_CUE = new RegExp(`\\b${NAME_CUE}\\s+["“][^"“”]*["”]`, 'gi')
const NAMED_BEFORE_CUE = new RegExp(`["“][^"“”]*["”]\\s+${NAME_CUE}\\b`, 'gi')
const withoutQuoted = (text: string): string => text.replace(NAMED_AFTER_CUE, ' ').replace(NAMED_BEFORE_CUE, ' ')

/** The routable text of a prompt: lower-cased, merchant-authored names and a leading greeting removed. */
const prepare = (text: string): string => normalizePrompt(withoutQuoted(text)).replace(GREETING, '')

// ── Intent classification ────────────────────────────────────────────────────

const JOURNEY_MAKE = /\b(?:build|create|draft|make|set ?up|start|want|need)\b[^.]*\b(?:journey|automation|drip|flow|series|sequence)\b/
const JOURNEY_TEMPLATE = /welcome series|abandoned cart (?:journey|flow|recovery)|win[- ]?back (?:journey|flow|series)/
// Goal language is a journey ask even without the word "journey": "win back customers
// who haven't bought in 90 days", "re-engage dormant subscribers".
const JOURNEY_GOAL = /\b(?:win[- ]?back|lapsed|stopped buying|re-?engage|dormant|abandoned carts?|cart abandon)/
const REVIEW_VERB = /\b(?:review|analy[sz]e|check|audit|improve|optimi[sz]e|edit|fix|pause|delete|understand|explain|summari[sz]e|performance)\b/

/** Something is done to a journey or its people that is there, whatever goal its name has: "stop the abandoned cart", "export my lapsed buyers". */
const NOT_TO_MAKE = /^(?:please )?(?:stop|halt|suspend|disable|deactivate|end|kill|resume|restart|re-?activate|activate|export|download|tag|untag|label|remove|compare|make sure|(?:turn|switch|shut) (?:off|on|down))\b|\b(?:turn|switch) (?:\S+ ){1,6}(?:off|on)\b|\bon hold\b|\b(?:paused|stopped|(?:switched|turned) off)$|\bnot that one\b|\bthe same for\b/
const REVIEW_QUESTION = /\b(?:was|were|did|how (?:good|well|is|are|many|big)|how's|performance|results|report|doing|any good)\b/
const CAMPAIGN_A = /\b(?:run|send|create|launch|draft|set ?up|start|schedule|build|make|want|need|plan)\b[^.]*\b(?:campaign|promo|promotion|blast|newsletter)\b/
const CAMPAIGN_B = /send .*(?:email|campaign)|email .*(?:blast|campaign)/
// "campaign revenue", "campaign performance" — here "campaign" is part of a METRIC's name, not the thing to create.
const CAMPAIGN_METRIC = /\bcampaigns?\s+(?:revenue|sales|performance|sends?|opens?|clicks?|results?|stats?|analytics|report|metrics?|roi|conversions?|orders?)\b/g
const ENGINE = /\brecommendation(?:s)?\s+(?:engine|widget|type)\b|which\s+(?:recommendation|engine)|\bengine\b.*\b(?:use|pick|choose|recommend)\b|shoppers\s+(?:should\s+)?see/
const PRODUCT = /\b(?:add|create|draft|write)\b.*\b(?:product|item|sku)\b|\bproduct description\b|\b(?:write|draft|create|rewrite|improve)\b.*\bdescriptions? (?:for|of)\b/
/** The name a product is given: "called Photo Finish" adds no photo. */
const NAMED = /\b(?:called|named|titled)\b.*$/
/** "Add a men's trail running shoe": a thing to sell, named by its kind, without the word "product". */
const ADDS_A_THING = /^(?:please |can you |could you |i want to |i'd like to )?(?:add|create|draft|list|sell) (?:an?|some|new|the|my) /
/** What is made or changed is something else: "add a photo to the mug", "create a shoe sale", "write a job description". */
const NOT_A_PRODUCT = /\b(?:sales?|giveaways?|surveys?|quiz(?:zes)?|photos?|pictures?|images?|videos?|options?|banners?|events?|contests?|competitions?|reviews?|policy|policies|blogs?)\b|\bjob descriptions?\b|\bto (?:the|my|our|a|this|that) (?!(?:store|shop|catalog(?:ue)?|products?|inventory|website|site|range|line)\b)/
/** "A description for my store", "for the About page": text about the shop, which no product has. */
const DESCRIBES_THE_SHOP = /\bdescriptions? (?:for|of) (?:(?:my|the|our|this|a|an) )?(?:(?:online|web|new) )?(?:store|shop|website|site|company|business|brand|team|[\w-]+ page|categor(?:y|ies)|collections?|segments?)\b/
const isProductAsk = (t: string): boolean => !NOT_A_PRODUCT.test(t.replace(NAMED, ' ')) && !DESCRIBES_THE_SHOP.test(t) && (PRODUCT.test(t) || (ADDS_A_THING.test(t) && !/\b(?:segments?|audiences?|campaigns?|journeys?|automations?|coupons?|discounts?|contacts?|customers?|orders?|users?|pages?|forms?|lists?|tags?|widgets?|charts?|tables?)\b/.test(t) && namesProductKind(t)))
/** A product to ADD, not a text about one: "Add a product called Trail Lamp", and not "Write a product description for…". */
export const asksForNewProduct = (text: string): boolean => {
  const t = prepare(text)
  // "Draft a text message for my VIPs about the new helmets" is a job of its own.
  return classifyIntent(text) === 'product' && !/\bdescriptions?\b/.test(t) && !marketingAsked(text, new Date())?.sure
}
// "Draft an email announcing our new product" is email copy, not a product description.
const NOT_PRODUCT_COPY = /\b(?:email|newsletter|campaign|sms|blog|post|announcement)\b/
/**
 * Asking FOR ideas or a subject line, or telling Da Vinci NOT to do something, is not a brief for the campaign
 * wizard or the product card ("I need ideas for a campaign", "Draft a subject line for my newsletter", "Don't
 * send the newsletter"). A brief that merely CONTAINS them is still a brief: "Send a newsletter with holiday
 * gift ideas", `Create a campaign with the subject line "Summer sale"`, "Don't forget to send a newsletter".
 */
const ASKS_FOR_CONTENT = /\b(?:ideas?|tips?|suggestions?|examples?|inspiration)\b|\b(?:draft|write|need|want|give me|get me|suggest|generate|come up with|brainstorm)\b[^.]*\bsubject lines?\b/
// ("Send me some newsletter tips" is not a send: `send me` names the recipient, and what follows is the content asked for.)
const LEADS_WITH_MAKE = /^(?:(?:please|kindly)\s+)?(?:(?:can|could|would|will) (?:you|u)\s+)?(?:(?:i(?:'d| would)? (?:want|need|like) to|let'?s|lets)\s+)?(?:run|send(?!\s+(?:me|us)\b)|create|launch|schedule|set ?up|start|build|make|plan)\b/
const NEGATED_LEAD = /^(?:don'?t|do not|never|stop)\b(?!\s+(?:forget|wait|hesitate|let))/
const isNotABrief = (t: string): boolean => NEGATED_LEAD.test(t) || (ASKS_FOR_CONTENT.test(t) && !LEADS_WITH_MAKE.test(t))

/**
 * Something is to be MADE: a real creating verb, or "I want / I need …" that isn't about looking at something
 * ("I want to see campaign revenue by folder" is a chart, "I want a campaign for lapsed buyers" is a brief).
 */
const READ_CUE = /\b(?:see|view|check|compare|look at|display|track|monitor|show|list)\b/
const REAL_CREATE = /\b(?:build|create|make|set ?up|define|save|start|draft|generate|add|send|run|launch|schedule|plan|write)\b/
const asksToMake = (t: string): boolean => REAL_CREATE.test(t) || (/\b(?:want|need)\b/.test(t) && !READ_CUE.test(t))

const REVENUE_WORD = /\b(?:revenue|sales|turnover|gmv|aov|average order value|earnings|takings)\b/
const REVENUE_STATUS = /\b(?:how(?:'?s| is| are| was| were| did| has| have| does| do)|what(?:'?s| is| are| was| were| did)|show me|give me|tell me|report(?: on)?|check|summary of|update on|overview of)\b/
const REVENUE_PERIOD = /\b(?:today|yesterday|so far|to date|this (?:week|month|quarter|year)|(?:last|past) (?:week|month|quarter|year|\d+ days?)|mtd|ytd|wtd|black friday|cyber monday)\b/
/** "Revenue in November", "sales since 1 December". */
const REVENUE_MONTH = new RegExp(`\\b(?:in|during|for|since|on|between|from) (?:the month of )?(?:\\d{1,2}(?:st|nd|rd|th)? )?${MONTH}`)
const HOW_MUCH = /\bhow much (?:money |revenue |cash )?(?:did|have|do|are|is|has|was) (?:we|i|(?:my|our|the) (?:online |web |main )?(?:store|shop|stores|shops|business|website|site)|amazon|e-?bay|instagram)\b[^.]*\b(?:ma(?:ke|de)|making|sell|sold|selling|earn(?:ed|ing)?|t(?:ake|ook|aken)|taking|br(?:ing|ought)|bringing|gross(?:ed)?|do|done|doing)\b|\bhow much (?:money |revenue |cash )?(?:we|i)(?:'ve| have)? (?:made|sold|earned|took|taken|brought in)\b|\bwhat (?:did|have) (?:we|i) (?:make|made|earn|earned|take|taken)\b(?=.*\b(?:today|yesterday|week|month|quarter|year|weekend|\w+day|in)\b)/
/** A figure of the Profit report, asked for as one: "how much did we spend on ads", "net revenue this week". */
const ASKS_FIGURE = /\bhow (?:much|many)\b|\bwhat(?:'s| is| are| was| were| did)\b|\bhow(?:'s| is| was| are)\b|\b(?:show|tell|give) me\b|^(?:my |our |the |total )?(?:net|profit|refunds|ad spend|fees)\b/
/** "How did Black Friday go?", "how did we do last week?", "how was business yesterday": the figures of those days. */
const HOW_IT_WENT = /^(?:so |and )?how (?:did (?:we|the (?:shop|store|business)|things|business|it|#) (?:do|go|perform)\b|(?:was|is|has) (?:business|trade|trading)\b)/
/** "How many orders did we get today?": counted with the revenue. Orders in a state ("waiting to be shipped") are another count. */
const ORDER_COUNT = /\b(?:how many|number of) (?:new |online |web |amazon |e-?bay |in[- ]store )?(?:orders|sales)\b/
const ORDER_STATE = /\b(?:wait(?:ing)?|await(?:ing)?|pending|open|unfulfilled|unshipped|ship(?:ped)?|sent|send|deliver(?:ed)?|return(?:s|ed)?|refund(?:s|ed)?|cancel(?:led|ed)?|unpaid|paid|draft|need|by|per|each)\b/
const ADVICE = /\b(?:increase|improve|boost|grow|raise|drive|lift|double|maximi[sz]e|optimi[sz]e|strateg(?:y|ies)|ideas?|tips?|advice|should|ways? to|how (?:can|do|could|would|should) (?:i|we)|help me|get more|more (?:sales|revenue))\b/
const CONTENT = /\b(?:draft|write|compose|email|newsletter|post|copy|subject line|campaign|promo|announcement|blog)\b/
/** Writing requests that merely mention a metric ("Draft a sales email…") are not widget asks. */
const COPY_REQUEST = /\b(?:draft|write|compose|rewrite|proofread|subject line|announcement|blog|caption|tweet)\b/
/**
 * "orders", "open rate", "top campaigns" — a short noun phrase that names a metric. A sentence
 * that merely contains one ("I want to review my welcome journey") is a conversation, not a
 * request for the Journeys in Flight widget.
 */
function looksLikeMetricAsk(t: string): boolean {
  return t.split(/\s+/).length <= 8 && !REVIEW_VERB.test(t) && !COPY_REQUEST.test(t) && !/^(?:i|we|help|let's|lets)\b/.test(t)
}
export const DIAGNOSTIC = /\b(?:drop(?:ped|ping)?|fell|fall(?:ing|en)?|declin(?:e|ed|ing)|decreas(?:e|ed|ing)|spik(?:e|ed|ing)|went (?:up|down)|(?:is|are|was|were) (?:up|down)|flat|stall(?:ed|ing)?|why|wrong|broken|problem|issue)\b/

/** "How's revenue this week?" / "how much did we make" — a status ask, not advice or copywriting. */
function isRevenueStatus(t: string): boolean {
  if (DIAGNOSTIC.test(t) || ADVICE.test(t)) return false
  // "How much do we sell the brass bell for?" is a price.
  if (HOW_MUCH.test(t)) return !/\b(?:sell|sold|selling|charg(?:e|ed|ing)) .+ for$/.test(t)
  if (ORDER_COUNT.test(t)) return !ORDER_STATE.test(t)
  // "How did we do on tickets last week?" is about tickets.
  if (HOW_IT_WENT.test(withoutDates(t)) && namesPeriod(t) && !CONTENT.test(t) && !beyondTotal(t) && !moneyAsked(t)) return true
  if (RANKS.test(t)) return false
  return REVENUE_WORD.test(t) && !CONTENT.test(t) && (REVENUE_STATUS.test(t) || REVENUE_PERIOD.test(t) || REVENUE_MONTH.test(t) || NAMES_DATES.test(t))
}

/** "How much did we refund last month?": answered with that figure, never with revenue. */
function isMoneyStatus(t: string, text: string): boolean {
  // Names are read with their capitals.
  if (!moneyAsked(text) || DIAGNOSTIC.test(t) || ADVICE.test(t) || CONTENT.test(t)) return false
  return ASKS_FIGURE.test(t) || REVENUE_PERIOD.test(t) || REVENUE_MONTH.test(t) || NAMES_DATES.test(t)
}

const SEGMENT_NOUN = /\b(?:segments?|audiences?|cohorts?|group of)\b|\b(?:vip|loyal|best|top) (?:customers?|buyers?|shoppers?|subscribers?)\b/
/** "Find people who opened an email", "I want a list of customers who bought twice": a segment without the word. */
const PEOPLE_WHO = /\b(?:people|customers|contacts|subscribers|shoppers|buyers|everyone|anyone) (?:who|that|with)\b/
const SEGMENT_VERB = /\b(?:build|create|make|set ?up|define|save|start|draft|generate|want|need|find|list|show)\b/
/** A making verb with a segment as its object, close by — "create a segment of…", "build an audience for…". */
const SEGMENT_MAKE = /\b(?:build|create|make|set ?up|define|save|draft|generate)\b[^.]{0,30}\b(?:segments?|audiences?|cohorts?)\b/
/** "Create a segment of people who clicked my last campaign", "… for my Black Friday campaign": the segment is what is made. */
const SEGMENT_FIRST = /^(?:(?:please|now|then)\s+)*(?:(?:can|could|would|will) (?:you|u)\s+)?(?:please\s+)?(?:(?:i(?:'d| would)? (?:want|need|like)(?: to)?|let'?s)\s+)?(?:(?:build|create|make|set ?up|define|save|draft|generate|need|want)\s+)?(?:me\s+)?(?:an?|the|my|new|another)\s+(?:(?!campaign|newsletter|promo)[\w-]+\s+){0,3}(?:segments?|audiences?|cohorts?)\b(?!\s+(?:campaign|newsletter))/
const isSegmentCreate = (t: string): boolean => (SEGMENT_NOUN.test(t) || (PEOPLE_WHO.test(t) && !CONTENT.test(t.replace(/\b(?:an? )?e-?mails?\b/g, '')))) && SEGMENT_VERB.test(t) && !isQuestion(t)

export function classifyIntent(text: string): Exclude<DvIntentKind, 'job'> {
  const t = prepare(text)
  if (isExplainQuestion(t)) return 'fallback'

  // Journey CREATION only. Reviews, journeys named in quotes (already being built) and
  // questions ("What's my cart abandonment rate?") go to the advisor.
  const asksToCreate = !/["“”]/.test(text) && !REVIEW_VERB.test(t) && !NOT_TO_MAKE.test(t) && !isQuestion(t)
  if (asksToCreate && (JOURNEY_MAKE.test(t) || JOURNEY_TEMPLATE.test(t))) return 'journey'

  // "Was my last campaign any good?" and "How do I run a campaign?" are questions for the
  // advisor, not briefs for the campaign wizard.
  // Any question ("What time should I send my campaign?", "Do I need a campaign for Black Friday?")
  // wants an answer, not a wizard.
  // Read outside what describes people: "customers who did not buy" and "people who were inactive" ask nothing.
  const isReviewQuestion = REVIEW_QUESTION.test(t.replace(/\b(?:who|whose|that (?:have|has|had|did|were|was|are))\b.*$/, ' '))
  const howTo = isHowTo(t)
  const asksForAnswer = isQuestion(t) || isNotABrief(t)
  if (SEGMENT_FIRST.test(t) && !asksForAnswer && !howTo) return 'segment'
  const forCampaign = t.replace(CAMPAIGN_METRIC, ' ')
  if (!isReviewQuestion && !howTo && !asksForAnswer && asksToMake(t) && (CAMPAIGN_A.test(forCampaign) || CAMPAIGN_B.test(forCampaign))) return 'campaign'

  // Goal language without the word "journey" ("win back customers who haven't bought in 90
  // days") — after the campaign check so "run a campaign to lapsed buyers" stays a campaign.
  // A request that names the thing to make as a segment is a segment, whatever goal it describes:
  // "Build a segment of lapsed customers" used to come back as a win-back journey.
  if (asksToCreate && JOURNEY_GOAL.test(t) && !SEGMENT_MAKE.test(t)) return 'journey'

  if (ENGINE.test(t)) return 'engine'
  if (!isReviewQuestion && !howTo && !asksForAnswer && isProductAsk(t) && !NOT_PRODUCT_COPY.test(t)) return 'product'
  if (isRevenueStatus(t) || isMoneyStatus(t, text)) return 'revenue'
  if (!isReviewQuestion && isSegmentCreate(t)) return 'segment'
  return 'fallback'
}

// ── Widget requests ──────────────────────────────────────────────────────────

export type VisualAsk = 'chart' | 'breakdown' | 'none'

/**
 * An errand: a delivery verb followed by something deliverable ("Send a weekly digest to subscribers"). "Run a
 * report on revenue by channel", "Show revenue by day since launch" and "Show sends per month" are not errands.
 */
const DELIVERY = /\b(?:send|schedule|launch|run)\b[^.]*\b(?:newsletters?|e-?mails?|campaigns?|promos?|promotions?|digests?|blasts?|messages?|sms|texts?)\b/

/**
 * How strongly the merchant asked to SEE something. 'chart' is an explicit ask — a chart word, "…to my
 * dashboard", a time-series verb ("show revenue over time"). 'breakdown' is only a "by <dimension>" or a
 * cadence word ("weekly", "by week"): enough to draw "revenue by channel", NOT enough to override an
 * action ("Send a weekly newsletter…", "Build a segment by country"). Names in quotes don't count —
 * `Review my data journey "Weekly Sales Report"` is not a request for a weekly chart.
 */
export function visualAsk(text: string): VisualAsk {
  const t = prepare(text)
  if (isHowTo(t)) return 'none'
  const req = parseWidgetRequest(t)
  if (req.family) return 'chart'
  // "Average daily revenue last month" is one figure, not a chart by day.
  if (/\b(?:average|avg|mean) daily\b|\baverage\b.*\b(?:per|a) day\b/.test(t)) return 'none'
  if (/\b(?:add|put|pin)\b.*\b(?:to|on) (?:my|the|this) dashboard\b/.test(t)) return 'chart'
  // "Send a weekly digest to subscribers" has a cadence word but is an errand, not a chart.
  if (req.dimension || req.grain) return DELIVERY.test(t) ? 'none' : 'breakdown'
  if (isQuestion(t)) return 'none'
  return req.timeShape && /\b(?:show|add|plot|make|create|build|draft|give me|put|pin|display|visuali[sz]e|track)\b/.test(t) ? 'chart' : 'none'
}

/** The merchant asked to SEE something: a chart word, a breakdown, a time series. */
export const wantsVisual = (text: string): boolean => visualAsk(text) !== 'none'

/** Can a breakdown-only ask ("… by country") override this intent? Only when the intent isn't an action. */
function breakdownBeatsIntent(intent: DvIntentKind, t: string): boolean {
  if (intent === 'fallback' || intent === 'revenue') return true
  // "Show contacts by segment" reads data; "Build a segment by country" creates one.
  return intent === 'segment' && !asksToMake(t)
}

const REMOVES_WIDGET = /^(?!.*\bsize charts?\b)(?:(?:please|can you|could you|i want to|i'd like to|now)\s+)*(?:remove|delete|hide|get rid of|take (?:off|down|away)|take(?! me\b))\b(?=.*\b(?:widgets?|charts?|graphs?|tiles?|kpis?|(?:off|from) (?:my|the|this) dashboard)\b)(?!.*\bto (?:my|the) )/

// ── Lane decision ────────────────────────────────────────────────────────────

export interface RouteContext {
  onDashboard: boolean
  /** A dashboard the draft can land on (the routed one, or the last viewed). */
  hasDashboard: boolean
  metrics: DashboardMetricDescriptor[]
  dashboardRange?: DashboardDatePreset
  /** Whether the account has a campaign or a journey called that, which is not out yet. */
  isWaiting?: (ask: OneCampaignAsk) => boolean
}

export type RouteDecision =
  | { lane: 'widget'; resolution: WidgetResolution }
  | { lane: 'widget-hint' }
  | { lane: 'intent'; intent: Exclude<DvIntentKind, 'fallback' | 'job'> }
  /** Something to look up or do in the account (src/davinci/jobs/ask.ts). */
  | { lane: 'job'; ask: JobAsk }
  /** The way to a page: one place id, or the two that fit as well as each other (src/davinci/places.ts). */
  | { lane: 'navigate'; places: string[]; /** What Da Vinci cannot do itself, said before the way there. */ cannot?: string }
  /** A guided tour: the one the request names, or `null` for "show me around" (all of them are offered). */
  | { lane: 'tour'; tour: TourId | null }
  | { lane: 'gemini' }

/**
 * A tour, a new store, or the way to a page, comes first when it is asked for in so many words ("take
 * me to orders", "open a store for my candles", "show me around"). A softer ask ("where do I see profit by
 * channel?") lets the lanes that can answer here go first, a chart that can be drawn or a figure that
 * can be given, and is offered the page only when they have nothing.
 */
export function routePrompt(text: string, ctx: RouteContext): RouteDecision {
  // A chart word used to be enough: "Remove the revenue chart" was answered with one more revenue chart.
  if (REMOVES_WIDGET.test(prepare(text))) {
    return { lane: 'navigate', places: ['dashboards/home'], cannot: 'I can’t take a widget off a dashboard. There, open the widget’s menu and choose Remove.' }
  }
  const ask = jobAsked(text, new Date())
  // An order is only looked up when nothing is to be made or drawn: "a segment of the customers in order 1042".
  if (ask && (ask.job !== 'find-order' || (classifyIntent(text) === 'fallback' && visualAsk(text) === 'none'))) return { lane: 'job', ask }
  const tour = tourAsked(text)
  if (tour) return { lane: 'tour', tour: tour.tour }
  if (asksForStore(text)) return { lane: 'navigate', places: [STORE_MAKER_PLACE] }
  const way = asksTheWay(text)
  const places = way ? placesAsked(text).map((place) => place.id) : []
  // "Show me the Sales Orders page", "open sales report": a page asked for as a page, whatever its name also means.
  const asPage = way === 'soft' && AS_A_PAGE.test(prepare(text))
  if ((way === 'hard' || asPage) && places.length) return { lane: 'navigate', places }

  // "Send the spring collection campaign": the one that is there, before a new one is made.
  const sent = ctx.isWaiting ? sendAsked(text, new Date()) : null
  if (sent && ctx.isWaiting!(sent)) return { lane: 'job', ask: sent }

  const decision = answerHere(text, ctx)
  // "Hide the Glide 350", "what does it cost?": nothing else answers it, and the shop may have a product called that.
  // A product named in full stands in quotes here: the "daily" in “Daily Greens” asks for no chart by day.
  const maybe = (decision.lane === 'gemini' || (decision.lane === 'widget-hint' && /“/.test(text))) && !places.length ? maybeJobAsked(text) : null
  if (maybe) return { lane: 'job', ask: maybe }
  if (places.length && (decision.lane === 'gemini' || decision.lane === 'widget-hint')) return { lane: 'navigate', places }
  // A size chart is a table on a product, not a chart to draw.
  if (decision.lane === 'widget-hint' && /\bsize charts?\b/i.test(text)) return { lane: 'navigate', places: ['products/size-charts'] }
  // A chart that can't be drawn, of something that has a page: "Show profit by channel".
  if (decision.lane === 'widget-hint' && !/\b(?:add|put|pin|create|make|build)\b/.test(prepare(text))) {
    const page = matchPlaces(text).map((place) => place.id)
    if (page.length === 1) return { lane: 'navigate', places: page }
  }
  return decision
}

/** While a product is being drafted: a question, the way to a page, a tour or a thank-you, which is not about the draft. */
export function isAside(text: string): boolean {
  const t = prepare(text)
  if (/^(?:how|what) about\b/.test(t)) return false // "How about a funnier tone?"
  const job = jobAsked(text, new Date())
  // "Make it $45", "set the price to $45": of the draft. Another product's place in the store, or its stock, is not.
  if (job?.job === 'set-price' || (job && isGoods(job) && 'product' in job && job.product?.by !== 'name')) return false
  return !!job || !!tourAsked(text) || asksForStore(text) || (!!asksTheWay(text) && matchPlaces(text).length > 0) || isQuestion(text) || isSignOff(text) || /^(?:ok(?:ay)?[, ]*)?(?:thanks?|thank you|great|perfect|cool|nice)(?: (?:a lot|so much|you))?[.!]*$/.test(t)
}

const AS_A_PAGE = /\b(?:page|screen|settings)\b|\blist$|^open\b.*\breports?$/

/** The lanes that answer in the conversation itself: a widget draft, a canned intent, or the advisor. */
function answerHere(text: string, ctx: RouteContext): RouteDecision {
  const t = prepare(text)
  if (isExplainQuestion(t)) return { lane: 'gemini' }

  const intent = classifyIntent(text)
  const resolve = () => resolveWidgetRequest(text, ctx.metrics, { dashboardRange: ctx.dashboardRange })

  // Explicit chart words beat canned cards; a breakdown or cadence word alone only beats a non-action.
  const ask = visualAsk(text)
  if (ask === 'chart' || (ask === 'breakdown' && breakdownBeatsIntent(intent, t))) {
    if (ctx.hasDashboard) {
      const resolution = resolve()
      if (resolution) return { lane: 'widget', resolution }
    }
    return intent !== 'fallback' ? { lane: 'intent', intent } : { lane: 'widget-hint' }
  }

  if (intent !== 'fallback') return { lane: 'intent', intent }

  // On a dashboard, a bare metric phrase ("orders", "show my open rate") is a request for that metric.
  // It must be NOTHING but the metric's name: "sales are slow", "boost sales" and "thanks for the orders"
  // mention a metric without asking to see it, so they go to the advisor.
  if (ctx.hasDashboard && ctx.onDashboard && !isQuestion(t) && !DIAGNOSTIC.test(t) && looksLikeMetricAsk(t)) {
    const resolution = resolve()
    if (resolution && namesOnlyMetric(resolution, ctx.metrics)) return { lane: 'widget', resolution }
  }
  return { lane: 'gemini' }
}
