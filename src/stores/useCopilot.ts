import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useDaVinciHistory } from '@/composables/useDaVinciHistory'
import type { DashboardWidgetDraft } from '@/stores/dashboards/types'
import type { DvCardDescriptor, DvQuickReply } from '@/composables/useDaVinciIntents'
import { makeId } from '@/davinci/conversation'
import { buildRecord, settle } from '@/davinci/history'
import type { PendingSlot } from '@/davinci/pendingSlot'
import { useAccountsStore } from '@/stores/useAccounts'
import { isStartedCampaignStage, useDaVinciOnboardingStore, type CampaignBrief, type CampaignReadinessItem } from '@/stores/useDaVinciOnboarding'
import type { SetupTaskStatus } from '@/stores/useOnboarding'
import type { CatalogDraft, CatalogFieldKey } from '@/composables/useCatalogGenerator'
import type {
  CatalogField,
  CatalogGateReason,
  CatalogMode,
  CatalogTarget,
  CatalogWallet,
} from '@/composables/catalogCopilotConfig'

// ── Shared conversation types ────────────────────────────────────────────────
// The conversation lives here (not in MpDaVinciBot) so it survives route
// changes, drawer close/reopen, and the drawer ↔ full-width ↔ full-page
// surfaces all render the same live thread.

/** A draft that has been added to a dashboard — persisted on the message so a remount can't offer Add twice. */
export interface AddedWidgetRef {
  title: string
  dashboardName: string
  widgetId: string
  dashboardId: string
  accountId: string
}

export interface DraftSetProps {
  drafts: DashboardWidgetDraft[]
  rationale: string
  conversationId: string
  /** The dashboard the drafts were made for — the intro sentence names it. */
  dashboardName?: string
  /** Set when the request named the dashboard: the drafts go there, whichever dashboard is on screen. */
  dashboardId?: string
  /** Per draft: what differs from what was asked for ("Orders can only be shown as a KPI tile…"). */
  notes?: Array<string | null>
  /** Per draft: the widget it became once added. */
  added?: Array<AddedWidgetRef | null>
}

export interface IntentCardsProps {
  cards: DvCardDescriptor[]
  quickReplies?: DvQuickReply[]
  /**
   * The quick replies belong to a live guided flow or an open clarification ("Use VIP…", "Open in journey
   * wizard") — they mean nothing once that is gone, so a restored conversation does not bring them back. Chips
   * that are just prompts to send ("Try one of these:") are not bound and are kept.
   */
  bound?: boolean
  /** 'pills' (default) · 'list' — full-width starting points with hints · 'compact' — small wrapping pills. */
  layout?: 'pills' | 'list' | 'compact'
  /** The session these replies belong to has ended — the replies hide rather than send into another one. */
  retired?: boolean
}

export interface CampaignOnboardingAction {
  label: string
  action: string
  icon?: string
}

export interface CampaignOnboardingProps {
  title: string
  description?: string
  step: number
  totalSteps: number
  items?: CampaignReadinessItem[]
  /** The brief the card stands for, and the draft it became: what its buttons act on. */
  brief?: CampaignBrief
  draftId?: number
  primaryAction?: CampaignOnboardingAction
  secondaryAction?: CampaignOnboardingAction
}

export interface SetupTaskCardItem {
  id: string
  label: string
  status: SetupTaskStatus
  minutes?: number
}

export interface SetupOnboardingProps {
  kind: 'goal' | 'plan' | 'task' | 'verification' | 'complete' | 'unsupported'
  title: string
  description?: string
  step: number
  totalSteps: number
  taskId?: string
  status?: SetupTaskStatus
  items?: SetupTaskCardItem[]
  primaryAction?: CampaignOnboardingAction
  secondaryAction?: CampaignOnboardingAction
}

// ── Catalog Co-Pilot cards (Da Vinci Catalog Management) ────────────────────
// Card status lives here, in the thread, not in the card: the full-page copilot
// remounts the bot, and an applied draft must still read as applied.

export type CatalogDraftStatus = 'draft' | 'applied' | 'discarded' | 'superseded' | 'inactive'

export interface CatalogDraftProps {
  draftId: string
  mode: CatalogMode
  field?: CatalogField
  productId?: number
  draft: CatalogDraft
  /** Current values for the drafted keys (enrich / field) — the diff's left side. */
  current?: CatalogDraft
  keys: CatalogFieldKey[]
  /** Create mode: the product it is for, the same through every change to it (useCatalogCopilot). */
  product?: string
  /** Where Apply lands — fixed when the draft is made. */
  target: CatalogTarget
  status: CatalogDraftStatus
  appliedKeys?: CatalogFieldKey[]
  /** Fields left blank on purpose (no price or brand stated). */
  gaps?: CatalogFieldKey[]
  /** Assumptions to check, one short sentence each. */
  notes?: string[]
}

export interface CatalogGateProps {
  reason: CatalogGateReason
  wallet: CatalogWallet
}

export interface CatalogNoticeProps {
  tone: 'error' | 'warning'
  headline: string
  description: string
  /** Re-sent by "Try again" — recoverable failures only. */
  retryPrompt?: string
}

export interface ChatComponent {
  type:
    | 'widgetDraftSet'
    | 'intentCards'
    | 'campaignOnboarding'
    | 'setupOnboarding'
    | 'catalogDraft'
    | 'catalogGate'
    | 'catalogNotice'
  props:
    | DraftSetProps
    | IntentCardsProps
    | CampaignOnboardingProps
    | SetupOnboardingProps
    | CatalogDraftProps
    | CatalogGateProps
    | CatalogNoticeProps
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  componentData?: ChatComponent[]
  /** Named tool steps the assistant "ran" for this reply (DvToolSteps disclosure). */
  toolSteps?: string[]
  /** What a revenue answer or a chart is about, as a request: what "and last month?" after it changes. */
  about?: string
}

/** Where a question was asked: its answer belongs there, wherever the merchant has gone since. */
export interface ThreadHome {
  accountId: string
  conversationId: string
}

/** Panel 400px · wide 720px · full = the whole content area (in-place takeover). */
export type CopilotWidthMode = 'panel' | 'wide' | 'full'

export const useCopilotStore = defineStore('copilot', () => {
  const isOpen = ref(false)
  const widthMode = ref<CopilotWidthMode>('panel')
  const isExpanded = computed(() => widthMode.value !== 'panel')
  /** Prompt queued by a feature surface; the bot consumes it on open so the panel never starts blank. */
  const pendingPrompt = ref<string | null>(null)

  // Live conversation — shared by every text-chat surface.
  const messages = ref<ChatMessage[]>([])
  const chatMode = ref(false)
  const conversationId = ref<string | null>(null)
  /** An open clarification ("which engine?") — shared with the thread so New chat clears it and both surfaces agree. */
  const pendingSlot = ref<PendingSlot | null>(null)
  const activeOnboardingAccountId = ref<string | null>(null)
  const readAloud = ref(false)
  const resumeMessage = ref<string | null>(null)

  /**
   * Bumped whenever the thread is swapped (New chat, restore, delete). A surface working on the old thread —
   * a reply on its way, a mic open — watches it and lets go, so nothing lands in a conversation it doesn't belong to.
   */
  const threadEpoch = ref(0)

  /** The id every message of this conversation shares (widget drafts and history point at it). */
  function ensureConversationId(): string {
    if (!conversationId.value) conversationId.value = makeId('c')
    return conversationId.value
  }

  // ── History ────────────────────────────────────────────────────────────────
  // The live thread is recorded under its conversationId shortly after it changes, and again as
  // the page goes away — so every conversation with a question in it can be reopened from the list.
  const history = useDaVinciHistory()
  const accounts = useAccountsStore()
  history.useAccount(accounts.activeId)
  let saveTimer: ReturnType<typeof setTimeout> | null = null

  function saveNow() {
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
    if (!messages.value.some((message) => message.role === 'user')) return
    const id = ensureConversationId()
    const previous = history.get(id)
    // Recorded before and gone since: deleted in another tab. It stays deleted until something new is said here.
    if (!previous && recorded?.id === id && recorded.length === messages.value.length) return
    const record = buildRecord(id, messages.value, previous, Date.now(), undefined, pendingSlot.value)
    if (record && record !== previous) history.save(record) // unchanged comes back as `previous`
    recorded = { id, length: messages.value.length }
  }
  /** What of the live thread is in the history. */
  let recorded: { id: string; length: number } | null = null

  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(saveNow, 400)
  }

  watch(messages, scheduleSave, { deep: true })
  if (typeof window !== 'undefined') window.addEventListener('pagehide', saveNow)

  function open() {
    isOpen.value = true
  }

  function openWithPrompt(prompt: string) {
    pendingPrompt.value = prompt
    isOpen.value = true
  }

  function consumePendingPrompt(): string | null {
    const prompt = pendingPrompt.value
    pendingPrompt.value = null
    return prompt
  }

  /** The guided first campaign, and not the guided setup: a brief begun in passing after that one ends with its conversation. */
  function beginOnboarding(accountId: string) {
    activeOnboardingAccountId.value = accountId
  }

  function setReadAloud(enabled: boolean) {
    readAloud.value = enabled
  }

  function queueResume(message: string) {
    resumeMessage.value = message
  }

  function consumeResume(): string | null {
    const message = resumeMessage.value
    resumeMessage.value = null
    return message
  }

  function close() {
    isOpen.value = false
  }

  /** The window is too narrow for a page beside the drawer: open, it lies over the page (App.vue says so). */
  const overlays = ref(false)

  /** Beside the page Da Vinci leads to, or out of its way where it would cover it. What it has to say waits for it to be opened. */
  function openBeside() {
    if (widthMode.value === 'full') widthMode.value = 'panel'
    if (overlays.value) close()
    else open()
  }

  /** The page Da Vinci opened is what is asked for: a drawer that covers it steps aside. */
  function makeWay() {
    if (isOpen.value) openBeside()
  }

  function toggle() {
    isOpen.value = !isOpen.value
  }

  function setWidthMode(mode: CopilotWidthMode) {
    widthMode.value = mode
  }

  /** Header chevron: panel ↔ wide. Full width is set explicitly via setWidthMode. */
  function toggleExpanded() {
    widthMode.value = widthMode.value === 'panel' ? 'wide' : 'panel'
  }

  // ── One conversation per account ───────────────────────────────────────────
  // Changing account puts the conversation away and shows the other account's own: an answer, a figure or a
  // draft of one account must never be read under another's name.
  const threadAccountId = ref(accounts.activeId)
  const putAway = new Map<string, { messages: ChatMessage[]; chatMode: boolean; conversationId: string | null; pendingSlot: PendingSlot | null }>()

  function changeAccount(next: string) {
    if (next === threadAccountId.value) return
    saveNow()
    settle(messages.value)
    putAway.set(threadAccountId.value, { messages: messages.value, chatMode: chatMode.value, conversationId: conversationId.value, pendingSlot: pendingSlot.value })
    threadAccountId.value = next
    history.useAccount(next)
    const kept = putAway.get(next)
    putAway.delete(next)
    messages.value = kept?.messages ?? []
    chatMode.value = kept?.chatMode ?? false
    conversationId.value = kept?.conversationId ?? null
    pendingSlot.value = kept?.pendingSlot ?? null
    pendingPrompt.value = null
    resumeMessage.value = null
    threadEpoch.value += 1
  }
  // Sync flush: callers change account and act in the same tick.
  watch(() => accounts.activeId, changeAccount, { flush: 'sync' })

  /** The conversation a question is being asked in. */
  const home = (): ThreadHome => ({ accountId: threadAccountId.value, conversationId: ensureConversationId() })
  /** The merchant is in another account or another conversation since, so the answer lands where nobody is looking. */
  const isElsewhere = (at: ThreadHome): boolean => at.accountId !== threadAccountId.value || at.conversationId !== conversationId.value

  /**
   * Puts an answer in the conversation it was asked in: the one on screen, one put away by changing account,
   * or one in the history (New chat, another one opened), whose question would have stayed without an answer.
   * False when that conversation was deleted: the answer is dropped.
   */
  function land(at: ThreadHome, message: ChatMessage): boolean {
    if (!isElsewhere(at)) {
      messages.value.push(message)
      return true
    }
    const kept = putAway.get(at.accountId)
    if (!kept || kept.conversationId !== at.conversationId) {
      const past = history.get(at.conversationId, at.accountId)
      const answered = past && buildRecord(at.conversationId, [...past.messages, message], past)
      if (answered) history.save(answered, at.accountId)
      return !!answered
    }
    kept.messages.push(message)
    const record = buildRecord(at.conversationId, kept.messages, history.get(at.conversationId, at.accountId))
    if (record) history.save(record, at.accountId)
    return true
  }

  /**
   * A campaign brief that began in passing ("run a campaign") ends with the conversation it began in, however
   * that ends. It used to stay open and take the first message of the next one as its answer. The guided
   * first campaign is kept.
   */
  function endPassingBrief() {
    const onboarding = useDaVinciOnboardingStore()
    const id = threadAccountId.value
    if (activeOnboardingAccountId.value !== id && onboarding.isEngagedFor(id)) onboarding.reset(id)
  }

  /** Records that draft `index` of a widgetDraftSet message became a real widget. */
  function markDraftAdded(messageId: string, index: number, added: AddedWidgetRef) {
    const message = messages.value.find((entry) => entry.id === messageId)
    const set = message?.componentData?.find((entry) => entry.type === 'widgetDraftSet')?.props as DraftSetProps | undefined
    if (!set) return
    const next = [...(set.added ?? [])]
    next[index] = added
    set.added = next
  }

  /** Records that a chat chart card was saved as a dashboard widget (so a remount can't save twice). */
  function markChartSaved(card: DvCardDescriptor, added: AddedWidgetRef) {
    if (card.type === 'chart') card.props.savedTo = added
  }

  /** Empties the thread. Does not record it first — callers that keep the conversation do that. */
  function clearThread() {
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
    endPassingBrief()
    messages.value = []
    chatMode.value = false
    conversationId.value = null
    pendingSlot.value = null
    threadEpoch.value += 1
  }

  /** New chat: the conversation so far stays in the history. */
  function resetConversation() {
    saveNow()
    clearThread()
  }

  /** Makes a recorded conversation the live thread. False when it is no longer in the history. */
  function restoreConversation(id: string): boolean {
    if (id === conversationId.value) return true
    const record = history.get(id)
    if (!record) return false
    saveNow() // the thread being left
    endPassingBrief()
    // A copy — the live thread mutates its messages in place, and the record must stay as it was recorded.
    const restored = JSON.parse(JSON.stringify(record.messages)) as ChatMessage[]
    settle(restored)
    messages.value = restored
    conversationId.value = record.id
    chatMode.value = true
    // The question on screen can still be answered: "Who should be in it?" was sent to the advisor after a refresh.
    pendingSlot.value = record.pending ?? null
    takeUpBrief(id)
    threadEpoch.value += 1
    return true
  }

  /** The campaign brief this conversation was in the middle of goes on: its question is the last thing on screen. */
  function takeUpBrief(id: string) {
    const onboarding = useDaVinciOnboardingStore()
    const saved = onboarding.peek(threadAccountId.value)
    if (saved?.conversationId === id && isStartedCampaignStage(saved.stage)) onboarding.begin(threadAccountId.value)
  }

  /** Deleting the conversation on screen clears the screen too — it would otherwise be recorded again. */
  function deleteConversation(id: string) {
    history.remove(id)
    if (id === conversationId.value) clearThread()
  }

  function deleteAllConversations() {
    history.clearAll()
    clearThread()
  }

  return {
    isOpen,
    isExpanded,
    widthMode,
    pendingPrompt,
    messages,
    chatMode,
    conversationId,
    threadEpoch,
    pendingSlot,
    activeOnboardingAccountId,
    readAloud,
    resumeMessage,
    open,
    openWithPrompt,
    consumePendingPrompt,
    ensureConversationId,
    beginOnboarding,
    setReadAloud,
    queueResume,
    consumeResume,
    close,
    overlays,
    openBeside,
    makeWay,
    toggle,
    setWidthMode,
    toggleExpanded,
    threadAccountId,
    home,
    isElsewhere,
    land,
    markDraftAdded,
    markChartSaved,
    resetConversation,
    restoreConversation,
    deleteConversation,
    deleteAllConversations,
  }
})
