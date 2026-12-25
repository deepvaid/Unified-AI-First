import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

export type DaVinciOnboardingStage =
  | 'welcome'
  | 'consent'
  | 'objective'
  | 'audience'
  | 'readiness'
  | 'draft'
  | 'handoff'
  | 'complete'

/**
 * The wizard is past its welcome / consent screens and not finished: the merchant has actually
 * started a campaign brief. A session created merely by opening a screen (or a hand-off link)
 * sits at `welcome` and must not swallow what they type later.
 */
export function isStartedCampaignStage(stage: DaVinciOnboardingStage): boolean {
  return stage !== 'welcome' && stage !== 'consent' && stage !== 'complete'
}

export type DaVinciInputMode = 'voice' | 'text'
export type CampaignReadinessStatus = 'ready' | 'needs-setup' | 'unknown'

export interface CampaignAudienceSelection {
  kind: 'list' | 'segment'
  id: number
  name: string
  count: number
}

export interface CampaignBrief {
  objective: string
  audience: CampaignAudienceSelection | null
  /** The occasion the request named ("Black Friday") — leads the draft's name and subject. Optional so sessions persisted before this field read as having none. */
  topic?: string | null
  /** What else the request said: its subject line, its discount, and when it should go out. */
  subject?: string | null
  offer?: string | null
  sendTime?: string | null
}

export interface CampaignReadinessItem {
  id: 'domain' | 'audience' | 'content'
  label: string
  description: string
  status: CampaignReadinessStatus
  routeName: string
  actionLabel: string
}

export interface DaVinciOnboardingSession {
  accountId: string
  freshAccount: boolean
  stage: DaVinciOnboardingStage
  inputMode: DaVinciInputMode | null
  brief: CampaignBrief
  /** Audience named before we asked, e.g. "send a campaign to VIPs". Consumed once the objective is known. */
  audienceHint: string | null
  /** Paused: the user stepped out mid-setup (off-topic question or explicit exit). Optional so sessions persisted before this field read as unpaused. */
  paused?: boolean
  readiness: CampaignReadinessItem[]
  draftId: number | null
  /** The brief as it stood when the draft was last written: what the merchant changed in the builder since is theirs. */
  draftBrief?: CampaignBrief | null
  /** The conversation the brief is held in: reopening that conversation takes the brief up again. */
  conversationId?: string | null
  lastRouteName: string | null
  startedAt: string
  updatedAt: string
}

const STORAGE_PREFIX = 'mp.davinci.campaign-onboarding.v1'

function storageKey(accountId: string) {
  return `${STORAGE_PREFIX}:${accountId}`
}

const STAGES: ReadonlySet<string> = new Set<DaVinciOnboardingStage>(['welcome', 'consent', 'objective', 'audience', 'readiness', 'draft', 'handoff', 'complete'])

/** What the browser kept can be edited or cut short: anything that is not a whole session is started afresh. */
function isSession(value: unknown, accountId: string): value is DaVinciOnboardingSession {
  const session = value as Partial<DaVinciOnboardingSession> | null
  const brief = session?.brief as Partial<CampaignBrief> | undefined
  const { audience } = brief ?? {}
  return !!session && session.accountId === accountId && STAGES.has(String(session.stage)) && Array.isArray(session.readiness)
    && typeof brief?.objective === 'string' && (audience === null || (typeof audience?.name === 'string' && typeof audience.count === 'number'))
}

function readSession(accountId: string): DaVinciOnboardingSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(storageKey(accountId))
    const session: unknown = raw ? JSON.parse(raw) : null
    return isSession(session, accountId) ? session : null
  } catch {
    return null
  }
}

const copyOf = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

function freshSession(accountId: string, freshAccount = false): DaVinciOnboardingSession {
  const now = new Date().toISOString()
  return {
    accountId,
    freshAccount,
    stage: 'welcome',
    inputMode: null,
    brief: { objective: '', audience: null },
    audienceHint: null,
    paused: false,
    readiness: [],
    draftId: null,
    lastRouteName: null,
    startedAt: now,
    updatedAt: now,
  }
}

export const useDaVinciOnboardingStore = defineStore('daVinciOnboarding', () => {
  const sessions = ref<Record<string, DaVinciOnboardingSession>>({})
  const activeAccountId = ref<string | null>(null)

  const activeSession = computed(() => {
    if (!activeAccountId.value) return null
    return sessions.value[activeAccountId.value] ?? null
  })

  const isActive = computed(() => {
    const stage = activeSession.value?.stage
    return !!stage && stage !== 'complete'
  })

  function persist(session: DaVinciOnboardingSession) {
    session.updatedAt = new Date().toISOString()
    sessions.value = { ...sessions.value, [session.accountId]: session }
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(storageKey(session.accountId), JSON.stringify(session))
    } catch {
      /* Private mode and storage quotas should not block onboarding. */
    }
  }

  /** Existing session for an account (memory or storage) without creating one. */
  function peek(accountId: string): DaVinciOnboardingSession | null {
    return sessions.value[accountId] ?? readSession(accountId)
  }

  /** True only for a STARTED, unfinished session that belongs to `accountId` — the only kind that may answer typed text. */
  function isEngagedFor(accountId?: string | null): boolean {
    const session = activeSession.value
    return !!accountId && activeAccountId.value === accountId && !!session && isStartedCampaignStage(session.stage)
  }

  function begin(accountId: string, options: { restart?: boolean; freshAccount?: boolean } = {}) {
    activeAccountId.value = accountId
    const existing = options.restart ? null : (sessions.value[accountId] ?? readSession(accountId))
    const session = existing ?? freshSession(accountId, options.freshAccount)
    persist(session)
    return session
  }

  function requireSession() {
    const session = activeSession.value
    if (!session) throw new Error('Da Vinci onboarding has not been started')
    return session
  }

  function setStage(stage: DaVinciOnboardingStage) {
    const session = requireSession()
    session.stage = stage
    persist(session)
  }

  function setInputMode(inputMode: DaVinciInputMode) {
    const session = requireSession()
    session.inputMode = inputMode
    persist(session)
  }

  function setObjective(objective: string) {
    const session = requireSession()
    session.brief.objective = objective
    session.stage = 'audience'
    persist(session)
  }

  function setAudienceHint(hint: string | null) {
    const session = requireSession()
    session.audienceHint = hint
    persist(session)
  }

  /** The parts of the brief that are read from the request: the occasion, a subject line, a discount, a send time. */
  function setDetails(details: Partial<CampaignBrief>) {
    const session = requireSession()
    Object.assign(session.brief, details)
    persist(session)
  }

  function setConversation(conversationId: string) {
    const session = requireSession()
    session.conversationId = conversationId
    persist(session)
  }

  /**
   * Takes up the brief a card stands for: an earlier campaign's in the same conversation, or one reopened from
   * the history. A card used to act on whichever brief was the latest.
   */
  function adopt(accountId: string, brief: CampaignBrief, draftId: number | null = null) {
    const session = begin(accountId, { restart: true, freshAccount: peek(accountId)?.freshAccount })
    session.brief = copyOf(brief)
    session.draftId = draftId
    session.draftBrief = draftId ? copyOf(brief) : null
    session.stage = 'readiness'
    persist(session)
  }

  function setPaused(paused: boolean) {
    const session = requireSession()
    session.paused = paused
    persist(session)
  }

  function setAudience(audience: CampaignAudienceSelection) {
    const session = requireSession()
    session.brief.audience = audience
    session.stage = 'readiness'
    persist(session)
  }

  function setReadiness(readiness: CampaignReadinessItem[]) {
    const session = requireSession()
    session.readiness = readiness
    session.stage = 'readiness'
    persist(session)
  }

  function setDraft(draftId: number) {
    const session = requireSession()
    session.draftId = draftId
    session.draftBrief = copyOf(session.brief)
    session.stage = 'draft'
    persist(session)
  }

  // The next two follow a card that is pressed, and a card outlives its brief (a refresh, New chat): with no
  // brief open there is nothing to note.
  function setLastRoute(routeName: string | null) {
    const session = activeSession.value
    if (!session) return
    session.lastRouteName = routeName
    persist(session)
  }

  function markHandoff(draftId: number, routeName = 'CreateCampaign') {
    const session = activeSession.value
    if (!session || session.draftId !== draftId) return
    session.stage = 'handoff'
    session.lastRouteName = routeName
    persist(session)
  }

  function complete() {
    const session = requireSession()
    session.stage = 'complete'
    persist(session)
  }

  function reset(accountId = activeAccountId.value) {
    if (!accountId) return
    sessions.value = Object.fromEntries(Object.entries(sessions.value).filter(([id]) => id !== accountId))
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(storageKey(accountId))
      } catch {
        /* Private mode and storage quotas should not block a reset. */
      }
    }
    if (activeAccountId.value === accountId) activeAccountId.value = null
  }

  return {
    sessions,
    activeAccountId,
    activeSession,
    isActive,
    isEngagedFor,
    peek,
    begin,
    setStage,
    setInputMode,
    setObjective,
    setAudienceHint,
    setDetails,
    setConversation,
    adopt,
    setPaused,
    setAudience,
    setReadiness,
    setDraft,
    setLastRoute,
    markHandoff,
    complete,
    reset,
  }
})
