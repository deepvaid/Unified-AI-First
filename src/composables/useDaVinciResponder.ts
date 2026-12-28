import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { type GeminiTurn } from '@/services/geminiClient'
import { RESUMES_CAMPAIGN, useDaVinciCampaignOnboarding, type CampaignOnboardingResponse } from '@/composables/useDaVinciCampaignOnboarding'
import { useDaVinciContext } from '@/composables/useDaVinciContext'
import { useDaVinciToasts } from '@/composables/useDaVinciToasts'
import { INTENT_STEPS, useDaVinciIntents, type DvIntentResult } from '@/composables/useDaVinciIntents'
import { useDaVinciSetupOnboarding, type SetupOnboardingResponse } from '@/composables/useDaVinciSetupOnboarding'
import { useDaVinciTarget } from '@/composables/useDaVinciTarget'
import { makeId, onTheCard } from '@/davinci/conversation'
import { landingPrompts } from '@/davinci/followUps'
import { followOn, inOwnDates, splitRequests } from '@/davinci/followOn'
import { withoutInvented } from '@/davinci/jobs/ask'
import { goodsAsked } from '@/davinci/jobs/goods'
import { asksForWords } from '@/davinci/jobs/textMessage'
import { asksForNewProduct, isQuestion, routePrompt, type DvIntentKind, type RouteContext, type RouteDecision } from '@/davinci/promptRouting'
import { draftFromResolution, rationaleFor, resolveWidgetRequest, timeBasisLabel } from '@/davinci/widgetRequest'
import { DASHBOARD_SOURCE_META, allMetrics, getAvailableMetrics, isDashboardSourceAvailable } from '@/stores/dashboards/metricCatalog'
import { useDashboardsStore } from '@/stores/useDashboards'
import type { DashboardWidgetDraft } from '@/stores/dashboards/types'
import { useCopilotStore, type AddedWidgetRef, type ChatComponent, type ChatMessage, type IntentCardsProps } from '@/stores/useCopilot'
import { useDaVinciOnboardingStore } from '@/stores/useDaVinciOnboarding'
import { useDaVinciSetupStore } from '@/stores/useDaVinciSetup'
import { STORE_MAKER_PLACE } from '@/davinci/places'
import { usePlgStore } from '@/stores/usePlg'
import { useStoreMakerStore } from '@/stores/useStoreMaker'

// One reply path for every Da Vinci conversation surface — the drawer and the full-page
// experience. They used to route separately, and drifted: the experience had no widget lane,
// no workspace context for Gemini, no way to stop a reply, and rendered none of the drafts
// the drawer could post into the shared thread.
//
// A turn is: flows (guided setup, then the campaign wizard) → `plan` (which lane answers,
// and what to show while it works) → `reply` (build the assistant message). Hosts own the
// pacing — the drawer's step ticker and Stop button, the experience's speech loop — and how
// a finished turn is shown and spoken.

export type DvFlowResponse = SetupOnboardingResponse | CampaignOnboardingResponse

export type DvFlowTurn =
  | { kind: 'setup'; response: SetupOnboardingResponse }
  | { kind: 'campaign'; response: CampaignOnboardingResponse }
  /** No flow claimed the message; `notices` are pause acknowledgements to show before the answer. */
  | { kind: 'pass'; notices: DvFlowResponse[] }

export type DvReplyLane = 'slot' | 'card' | 'widget' | 'widget-hint' | 'intent' | 'job' | 'navigate' | 'tour' | 'gemini'

export interface DvReplyPlan {
  lane: DvReplyLane
  /** The message as a request that stands on its own (src/davinci/followOn.ts). */
  request: string
  /** The second request of the message, offered under the answer to the first. */
  next: string | null
  route?: RouteDecision
  /** Tool steps to show while the reply is being worked out. */
  steps: string[]
  /** One line for the header while working. */
  status: string
  /** How long the working state lasts before the reply lands. */
  paceMs: number
  /** The answer to a word about the card above ("cancel that"), which is also what drops the card. */
  atCard?: () => DvIntentResult
}

interface ReplyOptions {
  history?: GeminiTurn[]
  signal?: AbortSignal
  /** The surface draws no product drafts: a new product is offered in Products instead. */
  handOverProducts?: boolean
}

export interface DvAssistantTurn {
  message: ChatMessage
  /** Spoken form; falls back to the text. */
  speech: string
  /** Plain caption for the voice surface. */
  caption: string
  /** Set for widget drafts — the voice surface renders the draft card. */
  draft: DashboardWidgetDraft | null
  note: string | null
  draftedCount: number
  /** The merchant asked for a new product, in words only the advisor could read: draft it, where that is possible. */
  newProduct?: string
}

/** "Here’s 1 widget I drafted for Overview." — plain text: it is also spoken, and Gemini sees it as history. */
export function draftCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'widget' : 'widgets'}`
}

export function draftIntro(count: number, dashboardName: string): string {
  return `Here’s ${draftCountLabel(count)} I drafted for ${dashboardName}. Select Add widget to review and confirm.`
}

/** Answers a short message after them can change: "and last month?", "make it over $1,000", "make it shorter" (src/davinci/followOn.ts). */
const CHANGEABLE = new Set<DvIntentKind>(['revenue', 'segment', 'product'])

const CLAIMS_DONE = /\bI(?:[’']ve| have)\b[^.]*\b(?:updated|lowered|raised|changed|moved|prepared|created|made|drafted|noted|hidden|added|removed|set|refunded|cancell?ed|marked|taken)\b/i
const NOT_CLEAR = 'I’m not sure what to do with that. Say it in other words, such as “Put the Glide 350 at $429” or “Move 10 to Texas”.'

export function useDaVinciResponder() {
  const copilot = useCopilotStore()
  const router = useRouter()
  const { pushToast } = useDaVinciToasts()
  const intents = useDaVinciIntents()
  const setupOnboarding = useDaVinciSetupOnboarding()
  const campaignOnboarding = useDaVinciCampaignOnboarding()
  const setupStore = useDaVinciSetupStore()
  const onboarding = useDaVinciOnboardingStore()
  const { contextBlock } = useDaVinciContext()
  const target = useDaVinciTarget()

  /** Someone signed up for this account: its dashboard starts with four figures, and charts come with sales. */
  const isNew = computed(() => usePlgStore().signedUp(target.accountId.value ?? ''))

  /** What the router needs to know about where we are — drives the lane, the chips and the pills. */
  const routeContext = computed<RouteContext>(() => ({
    onDashboard: target.isDashboardRoute.value,
    hasDashboard: !!(target.accountId.value && target.dashboard.value),
    // The widgets draw the demo company's figures: an account someone signed up for has none to draw yet.
    metrics: isNew.value ? [] : getAvailableMetrics(target.account.value),
    dashboardRange: target.dashboard.value?.filters.rangePreset,
    isWaiting: intents.isWaiting,
  }))

  // ── 1. Guided flows ────────────────────────────────────────────────────────
  // Setup first, then the campaign wizard — and each only answers for the account it belongs to, and only
  // once the merchant has actually started it (a session opened by merely visiting a screen stays out of the way).
  // Either pauses itself for off-topic questions; the pause notice is acknowledged once, then the
  // normal assistant answers the actual question.
  function flowTurn(text: string, accountId: string | null): DvFlowTurn {
    const setupResponse = setupStore.isEngagedFor(accountId) ? setupOnboarding.handleText(text) : null
    if (setupResponse) return { kind: 'setup', response: setupResponse }

    const engaged = onboarding.isEngagedFor(accountId)
    // "Resume the spring collection campaign" is about one that is there, and not about a brief that was left.
    const campaignResponse = intents.resumesOneHere(text) ? null : engaged ? campaignOnboarding.handleText(text)
      : accountId && RESUMES_CAMPAIGN.test(text) && !isQuestion(text) && (campaignOnboarding.hasBrief(accountId) || !intents.isSurelyJob(text)) ? campaignOnboarding.pickUp(accountId) : null
    if (campaignResponse) return { kind: 'campaign', response: campaignResponse }

    const notices = [setupOnboarding.consumePauseNotice(), campaignOnboarding.consumePauseNotice()].filter(
      (notice): notice is DvFlowResponse => !!notice,
    )
    return { kind: 'pass', notices }
  }

  /** A flow's (or a plain intent's) response as a chat message: setup goal chips, campaign readiness card, quick replies… */
  function flowMessage(response: DvFlowResponse | DvIntentResult): ChatMessage {
    const components: ChatComponent[] = []
    const cards = 'cards' in response ? response.cards ?? [] : []
    if (cards.length || response.quickReplies?.length) {
      // A wizard's own replies are always bound to it; a plain intent's only while it holds a clarification open.
      const bound = !('pending' in response) || !!response.pending
      components.push({ type: 'intentCards', props: { cards, quickReplies: response.quickReplies, bound } })
    }
    if ('onboardingCard' in response && response.onboardingCard) {
      components.push({ type: 'campaignOnboarding', props: response.onboardingCard })
    }
    if ('setupCard' in response && response.setupCard) {
      components.push({ type: 'setupOnboarding', props: response.setupCard })
    }
    return {
      id: makeId('a'),
      role: 'assistant',
      text: response.reply,
      componentData: components.length ? components : undefined,
      toolSteps: 'steps' in response ? response.steps : undefined,
    }
  }

  // ── 2. Which lane answers ──────────────────────────────────────────────────
  /** What the answer on screen is about, when a short message after it can only be about the same. */
  const about = (): string | null => [...copilot.messages].reverse().find((message) => message.role === 'assistant')?.about ?? null

  /** With the products it names in full in quotes, when it is about them: any other request goes on as it was said. */
  function named(text: string): string {
    const quoted = intents.withNames(text)
    return quoted !== text && goodsAsked(quoted) ? quoted : text
  }

  function plan(text: string): DvReplyPlan {
    // A reply that answers an open clarification (engine page, journey goal, yes/no) is a
    // conversational turn, not tool work. Anything else releases the slot and routes fresh.
    if (intents.claimsPendingSlot(text)) return { lane: 'slot', request: text, next: null, steps: [], status: 'Working on it…', paceMs: 900 }

    // "Yes", "cancel that", "undo it": about the card that waits above, and never about the order on it.
    const atCard = intents.answerAtCard(text)
    if (atCard) return { lane: 'card', request: text, next: null, steps: [], status: 'Working on it…', paceMs: 400, atCard }

    const said = followOn(text, about(), intents.isProduct)
    // "Pause it", "change the address" on the page of one subscription: that one, when nothing in the conversation is meant.
    const { first, next } = splitRequests(named(said === text ? followOn(text, intents.pageAbout()) : said), routeContext.value)
    return { ...planFor(first), next }
  }

  function planFor(request: string): DvReplyPlan {
    return { ...laneFor(request), request, next: null }
  }

  function laneFor(request: string): Omit<DvReplyPlan, 'request' | 'next'> {
    const route = routePrompt(request, routeContext.value)
    const dashboard = target.dashboard.value

    if (route.lane === 'widget' && dashboard) {
      const metric = route.resolution.metric
      const label = metric.label.toLowerCase()
      const basis = timeBasisLabel(metric, dashboard.filters.rangePreset).toLowerCase()
      return {
        lane: 'widget',
        route,
        steps: [`Check ${dashboard.name} widgets`, `Pull ${label} · ${basis}`, 'Draft widget'],
        status: `Pulling ${label} · ${basis}`,
        paceMs: 1200,
      }
    }
    if (route.lane === 'widget-hint') {
      return { lane: 'widget-hint', route, steps: INTENT_STEPS.fallback, status: 'Working on it…', paceMs: 1200 }
    }
    if (route.lane === 'intent') {
      return { lane: 'intent', route, steps: INTENT_STEPS[route.intent], status: 'Working on it…', paceMs: 1200 }
    }
    if (route.lane === 'job') return { lane: 'job', route, steps: INTENT_STEPS.job, status: 'Looking it up…', paceMs: 700 }
    // The way to a page, or a tour: looked up, not worked out, so there are no tool steps and little to wait for.
    if (route.lane === 'navigate') return { lane: 'navigate', route, steps: [], status: 'Finding the page…', paceMs: 600 }
    if (route.lane === 'tour') return { lane: 'tour', route, steps: [], status: 'Working on it…', paceMs: 600 }
    return { lane: 'gemini', route, steps: INTENT_STEPS.fallback, status: 'Working on it…', paceMs: 1200 }
  }

  // ── 3. The reply ───────────────────────────────────────────────────────────
  function fromIntentResult(res: DvIntentResult, about?: string): DvAssistantTurn {
    const components: ChatComponent[] = []
    if (res.cards.length || res.quickReplies?.length) {
      components.push({ type: 'intentCards', props: { cards: res.cards, quickReplies: res.quickReplies, bound: !!res.pending || !!res.bound } })
    }
    // A campaign request that named its goal and audience goes straight to the wizard's readiness card.
    if (res.onboardingCard) components.push({ type: 'campaignOnboarding', props: res.onboardingCard })
    return {
      message: {
        id: makeId('a'),
        role: 'assistant',
        text: res.reply,
        toolSteps: res.steps,
        componentData: components.length ? components : undefined,
        ...(about ?? res.about ? { about: about ?? res.about } : {}),
      },
      speech: res.speech ?? res.reply,
      caption: res.reply,
      draft: null,
      note: null,
      draftedCount: 0,
    }
  }

  /** "…to the Commerce Overview dashboard": the dashboard a request names, by its whole name. */
  function dashboardNamed(text: string) {
    const said = text.toLowerCase()
    if (!/\bdashboard\b/.test(said) || !target.accountId.value) return undefined
    return useDashboardsStore().getDashboardsForAccount(target.accountId.value)
      .filter((dashboard) => said.includes(`${dashboard.name.toLowerCase()} dashboard`) || (/dashboard$/i.test(dashboard.name) && said.includes(dashboard.name.toLowerCase())))
      .sort((a, b) => b.name.length - a.name.length)[0]
  }

  function widgetTurn(route: Extract<RouteDecision, { lane: 'widget' }>, text: string, steps: string[]): DvAssistantTurn {
    const named = dashboardNamed(text)
    const dashboard = named ?? target.dashboard.value!
    const { resolution } = route
    const draft: DashboardWidgetDraft = {
      ...draftFromResolution(resolution, dashboard.id, text),
      lastRefreshedAt: new Date().toISOString(),
    }
    const intro = draftIntro(1, dashboard.name)
    return {
      message: {
        id: makeId('a'),
        role: 'assistant',
        text: intro,
        toolSteps: steps,
        about: `Show ${resolution.metric.defaultTitle.toLowerCase()}`,
        componentData: [
          {
            type: 'widgetDraftSet',
            props: {
              drafts: [draft],
              rationale: rationaleFor(resolution),
              conversationId: copilot.ensureConversationId(),
              dashboardName: dashboard.name,
              ...(named ? { dashboardId: named.id } : {}),
              notes: [resolution.note ?? null],
            },
          },
        ],
      },
      speech: intro,
      caption: intro,
      draft,
      note: resolution.note ?? null,
      draftedCount: 1,
    }
  }

  /** Nothing to draw: what the request names is not in this account's plan, or is no figure Da Vinci knows. */
  function hintTurn(request: string): DvAssistantTurn {
    if (isNew.value) return fromIntentResult(intents.noCharts())
    const prompts = landingPrompts(routeContext.value)
    const elsewhere = resolveWidgetRequest(request, allMetrics())?.metric
    const locked = elsewhere && !isDashboardSourceAvailable(elsewhere.dataSource, target.account.value)
    const why = locked
      ? `${elsewhere.label} comes from ${DASHBOARD_SOURCE_META[elsewhere.dataSource].label}, which isn’t in this account’s plan.`
      : 'I couldn’t match that to a figure I can draw.'
    const reply = `${why} ${prompts.length ? 'Try one of these, or describe the number you want to see.' : 'Describe another number you want to see.'}`
    return {
      message: {
        id: makeId('a'),
        role: 'assistant',
        text: reply,
        componentData: [
          {
            type: 'intentCards',
            props: {
              cards: [
                {
                  type: 'insight',
                  props: {
                    headline: 'Try a widget-ready prompt',
                    description: `I can draw ${drawable()}.`,
                    severity: 'info',
                    icon: 'sparkles',
                  },
                },
              ],
              quickReplies: prompts.map((prompt) => ({ label: prompt, value: prompt, icon: 'plus' })),
            },
          },
        ],
      },
      speech: reply,
      caption: reply,
      draft: null,
      note: null,
      draftedCount: 0,
    }
  }

  /** A few of the figures this account has: "revenue over time, orders and open rate". */
  function drawable(): string {
    const labels = [...new Map(routeContext.value.metrics.map((metric) => [metric.dataSource, metric.label.toLowerCase()])).values()]
    return labels.length > 1 ? `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}` : (labels[0] ?? 'the figures of the clouds in this account’s plan')
  }

  /** Builds the assistant turn. Only the Gemini lane waits; it rethrows the caller's own abort. */
  async function reply(
    replyPlan: DvReplyPlan,
    text: string,
    opts: ReplyOptions = {},
  ): Promise<DvAssistantTurn> {
    const turn = await answerTo(replyPlan, replyPlan.request, text, opts)
    return replyPlan.next ? withNext(turn, replyPlan.next) : turn
  }

  /** The second request of a message is not dropped: it is named, and one press away. */
  function withNext(turn: DvAssistantTurn, next: string): DvAssistantTurn {
    const line = `I take these one at a time. Next: “${next.replace(/[“”]/g, '')}”.`
    const parts = turn.message.componentData ?? []
    const chip = { label: next.replace(/[“”]/g, ''), value: next, icon: 'arrow-right' }
    const cards = parts.find((part) => part.type === 'intentCards')?.props as IntentCardsProps | undefined
    if (cards) cards.quickReplies = [chip, ...(cards.quickReplies ?? [])]
    else parts.push({ type: 'intentCards', props: { cards: [], quickReplies: [chip] } })
    return { ...turn, speech: `${turn.speech} ${line}`, message: { ...turn.message, text: `${turn.message.text}\n${line}`, componentData: parts } }
  }

  async function answerTo(
    replyPlan: DvReplyPlan,
    request: string,
    text: string,
    opts: ReplyOptions,
  ): Promise<DvAssistantTurn> {
    if (opts.handOverProducts && replyPlan.lane === 'intent' && asksForNewProduct(request)) {
      const handOver = intents.productHandOver(request)
      if (handOver) return fromIntentResult(handOver)
    }
    if (replyPlan.atCard) return fromIntentResult(replyPlan.atCard())
    if (replyPlan.lane === 'widget' && replyPlan.route?.lane === 'widget') return widgetTurn(replyPlan.route, request, replyPlan.steps)
    if (replyPlan.lane === 'widget-hint') return hintTurn(request)
    if (replyPlan.route?.lane === 'navigate' && replyPlan.route.places[0] === STORE_MAKER_PLACE) useStoreMakerStore().suggest(request)
    if (replyPlan.route?.lane === 'navigate') return fromIntentResult(intents.placeAnswer(replyPlan.route.places, replyPlan.route.cannot))
    const advisor = replyPlan.lane === 'gemini' || (replyPlan.lane === 'job' && intents.forAdvisor(request))
    if (replyPlan.lane === 'job' && !advisor) return fromIntentResult(intents.doJob(request))
    if (replyPlan.route?.lane === 'tour') return fromIntentResult(intents.tourAnswer(replyPlan.route.tour))
    if (advisor) {
      const advice = await intents.answer(text, { history: opts.history, context: contextBlock.value, signal: opts.signal, isJob: replyPlan.lane === 'job' })
      // The advisor recognised one of Da Vinci's own skills in other words, a slip of the keyboard or another
      // language, and wrote the request out: it is answered as if it had been typed so. Once, and only by a
      // skill: written out as something the rules still can't place, the advisor's own words stand.
      // An amount or a product in it that nobody named is asked for instead.
      const last = copilot.messages.slice(-6)
      const talk = [...last.map((message) => `${message.text}${message.role === 'assistant' ? onTheCard(message) : ''}`), text].join('\n')
      const said = [...last.filter(({ role }) => role === 'user').map((message) => message.text), text].join('\n')
      const own = advice.request ? intents.inOwnWords(withoutInvented(inOwnDates(advice.request, text), { said, talk, facts: contextBlock.value }, new Date()), text, talk) : null
      if (own && typeof own !== 'string') return fromIntentResult({ ...own, steps: replyPlan.steps })
      // Its words for a text held a promise nobody made: what was asked is drafted with the app's own, and the card says so.
      // The same when it was asked for them ("in Spanish") and sent none.
      const isWordless = !!own && replyPlan.lane === 'job' && (asksForWords(own) || (intents.asksForStyle(request) && !intents.hasWords(own)))
      // Two requests in another language come back as one sentence: the first is done, and the second offered next.
      const parts = own && !isWordless ? splitRequests(named(own), routeContext.value) : null
      const again = parts ? planFor(parts.first) : null
      if (again && again.lane !== 'gemini' && again.lane !== 'widget-hint' && !intents.forAdvisor(again.request, true)) {
        const first = await answerTo(again, again.request, again.request, opts)
        const turn = parts!.next && !replyPlan.next ? withNext(first, parts!.next) : first
        return asksForNewProduct(again.request) ? { ...turn, newProduct: again.request } : turn
      }
      // It can only be a job, and nobody had better words for it: what is not understood is said, by the app itself.
      if (replyPlan.lane === 'job' && intents.isSurelyJob(request)) return fromIntentResult(intents.doJob(request))
      // It wrote a request that nothing here can take on, and speaks as if it had been done.
      if (advice.request && CLAIMS_DONE.test(advice.reply)) return fromIntentResult({ ...advice, reply: NOT_CLEAR, speech: NOT_CLEAR, cards: [] })
      return fromIntentResult(advice)
    }
    const intent = replyPlan.route?.lane === 'intent' ? replyPlan.route.intent : null
    return fromIntentResult(intents.handle(request), intent && CHANGEABLE.has(intent) ? request : undefined)
  }

  // ── 4. After a draft is added ──────────────────────────────────────────────
  /** Remembers on the message that draft `index` became a widget, and says so — one toast, with a link. */
  function announceDraftAdded(added: AddedWidgetRef, messageId: string, index: number) {
    copilot.markDraftAdded(messageId, index, added)
    pushToast({
      title: `Widget added to ${added.dashboardName}`,
      sub: added.title,
      action: 'View',
      onAction: () => {
        void router.push({ name: 'DashboardDetail', params: { accountId: added.accountId, dashboardId: added.dashboardId } }).then(() => copilot.makeWay())
      },
    })
  }

  return {
    intents,
    target,
    routeContext,
    flowTurn,
    flowMessage,
    plan,
    reply,
    offlineTurn: () => fromIntentResult(intents.offline()),
    announceDraftAdded,
  }
}
