// Da Vinci conversation history: what gets recorded, how much of it, and what a stored
// list has to look like to be trusted.
//
// The history used to hold a title per *widget draft* — no transcript, so choosing a row
// could only close the panel, only conversations that drafted a widget appeared at all, and
// a row's id never matched the live conversation. A record is now the conversation itself
// (capped), keyed by the copilot `conversationId`. Pure — see tests/davinci/history.test.ts.

import type { ChatComponent, ChatMessage, DraftSetProps } from '../stores/useCopilot.ts'
import type { PendingSlot } from './pendingSlot.ts'
import { jobAsked } from './jobs/ask.ts'
import { settleJob, type JobCardProps } from './jobs/card.ts'

export interface HistoryConversation {
  /** The copilot `conversationId` — the live thread and its record are the same id. */
  id: string
  /** The first thing the merchant asked; fixed once recorded. */
  title: string
  icon: string
  createdAt: number
  /** Last activity — what the list sorts and groups by. */
  updatedAt: number
  draftedCount: number
  addedCount: number
  questions: number
  /** The transcript, newest `HISTORY_LIMITS.messages` only. */
  messages: ChatMessage[]
  /** The question of Da Vinci's that was waiting for an answer. */
  pending?: PendingSlot
}

export interface GroupedHistory {
  today: HistoryConversation[]
  yesterday: HistoryConversation[]
  lastWeek: HistoryConversation[]
  older: HistoryConversation[]
}

export interface HistoryLimits {
  /** Messages kept per conversation. */
  messages: number
  /** Conversations kept. */
  conversations: number
  /** Serialized size (characters) of the whole list. */
  bytes: number
}

export const HISTORY_LIMITS: HistoryLimits = { messages: 40, conversations: 30, bytes: 600_000 }

/** Each account's conversations are kept on their own: figures of one never show under another's name. */
export const historyKey = (accountId: string): string => `davinci-history-v3:${accountId}`

/** The one list all accounts shared before. It goes to the account in use when it is found (`adoptShared`). */
export const SHARED_HISTORY_KEY = 'davinci-history-v2'

/** Keys of earlier layouts — title-only history and a snapshot nothing ever wrote. Removed on load. */
export const LEGACY_HISTORY_KEYS = ['davinci-history-v1', 'davinci-active-conversation-v1']

const TITLE_MAX = 60

/** One pasted essay must not evict every other conversation: recorded message text is capped. */
export const MESSAGE_TEXT_MAX = 8_000

const ICON_BY_KEYWORD: Array<{ match: RegExp; icon: string }> = [
  { match: /(email|campaign|open|click)/i, icon: 'mail' },
  { match: /(revenue|order|sale|cart|checkout)/i, icon: 'shopping-cart' },
  { match: /(contact|audience|segment|customer)/i, icon: 'users' },
  { match: /(ticket|support)/i, icon: 'message-square' },
  { match: /(product|inventory|tag)/i, icon: 'tag' },
  { match: /(channel|trend|over time|line|chart)/i, icon: 'line-chart' },
  { match: /(funnel|conversion|drop)/i, icon: 'filter' },
]

/** Every part a message can hold. One that is missing here makes its whole conversation unreadable after a reload. */
const COMPONENT_TYPES = new Set<string>(
  Object.keys({
    widgetDraftSet: 1, intentCards: 1, campaignOnboarding: 1, setupOnboarding: 1, catalogDraft: 1, catalogGate: 1, catalogNotice: 1,
  } satisfies Record<ChatComponent['type'], 1>),
)

/**
 * Guided-flow cards are live controls over a session that has since moved on — the transcript keeps their words,
 * not their buttons. A campaign's readiness card carries its own brief, so its buttons go on working.
 */
const isSessionBound = (component: ChatComponent): boolean =>
  component.type === 'setupOnboarding' || (component.type === 'campaignOnboarding' && !(component.props as { brief?: unknown }).brief)

export function inferIcon(title: string): string {
  for (const entry of ICON_BY_KEYWORD) {
    if (entry.match.test(title)) return entry.icon
  }
  return 'sparkles'
}

/** The first user message, on one line and short enough for a row. */
export function titleFrom(messages: ChatMessage[]): string {
  const first = messages.find((message) => message.role === 'user')?.text.replace(/\s+/g, ' ').trim()
  if (!first) return 'New conversation'
  return first.length > TITLE_MAX ? `${first.slice(0, TITLE_MAX - 1).trimEnd()}…` : first
}

/**
 * What a restored message keeps. Guided-flow cards go (see isSessionBound), and so do the quick-reply chips
 * that are bound to a wizard or an open clarification ("Use VIP…", "Open in journey wizard"): that session is
 * gone by the time the conversation is reopened, so clicked they would be sent as an ordinary prompt and do
 * nothing they promised. Chips that are just prompts to send ("Try one of these:") stay — the message text
 * points at them.
 */
function persistable(message: ChatMessage): ChatMessage {
  const text = message.text.length > MESSAGE_TEXT_MAX ? `${message.text.slice(0, MESSAGE_TEXT_MAX - 1).trimEnd()}…` : message.text
  const kept: ChatComponent[] = []
  for (const component of message.componentData ?? []) {
    if (isSessionBound(component)) continue
    if (component.type === 'intentCards') {
      const props = component.props as { cards?: unknown[]; quickReplies?: Array<{ value: string }>; bound?: boolean }
      if (!props.bound) {
        kept.push(component)
        continue
      }
      const { quickReplies, ...rest } = props
      // "olivia.murphy2@aol.com" under "Which one is it?" sends a whole request, which can be sent at any time.
      const whole = (quickReplies ?? []).filter(({ value }) => !!jobAsked(value, new Date()))
      if (rest.cards?.length || whole.length) kept.push({ ...component, props: { ...rest, ...(whole.length ? { quickReplies: whole, bound: false } : {}) } as never })
      continue
    }
    kept.push(component)
  }
  const { componentData: _components, ...rest } = message
  return kept.length ? { ...rest, text, componentData: kept } : { ...rest, text }
}

/**
 * A conversation nobody is working in any more — opened from the history, or left by changing account. The
 * product form its drafts were for is gone, so an open draft reads as inactive and starting points are put away.
 */
export function settle(messages: ChatMessage[]): void {
  for (const component of messages.flatMap((message) => message.componentData ?? [])) {
    if (component.type === 'catalogDraft') {
      const draft = component.props as { status: string }
      if (draft.status === 'draft') draft.status = 'inactive'
    } else if (component.type === 'intentCards') {
      const held = component.props as { layout?: string; retired?: boolean; cards?: { type: string; props: unknown }[] }
      if (held.layout === 'list') held.retired = true
      for (const card of held.cards ?? []) if (card.type === 'job') settleJob(card.props as JobCardProps)
    }
  }
}

/** What a conversation did: widgets drafted, widgets added (drafts added + charts saved), questions asked. */
export function summarize(messages: ChatMessage[]): { drafted: number; added: number; questions: number } {
  let drafted = 0
  let added = 0
  let questions = 0
  for (const message of messages) {
    if (message.role === 'user') questions += 1
    for (const component of message.componentData ?? []) {
      if (component.type === 'widgetDraftSet') {
        const set = component.props as DraftSetProps
        drafted += set.drafts.length
        added += (set.added ?? []).filter(Boolean).length
      } else if (component.type === 'intentCards') {
        const cards = (component.props as { cards?: Array<{ type: string; props: { savedTo?: unknown } }> }).cards ?? []
        added += cards.filter((card) => card.type === 'chart' && card.props.savedTo).length
      }
    }
  }
  return { drafted, added, questions }
}

/**
 * The record for the live thread, or null while the merchant has said nothing. `previous` keeps the
 * title, icon and start time stable, and lets an unchanged transcript (a conversation that was only
 * opened) come back untouched — so viewing an old conversation doesn't move it to the top of the list.
 */
export function buildRecord(
  id: string,
  messages: ChatMessage[],
  previous?: HistoryConversation,
  now: number = Date.now(),
  limits: HistoryLimits = HISTORY_LIMITS,
  pending?: PendingSlot | null,
): HistoryConversation | null {
  if (!messages.some((message) => message.role === 'user')) return null
  // A snapshot, not a view: the live thread keeps mutating its messages (a draft is added, a chart saved),
  // and a record sharing those objects would never look changed — or keep changing behind the list's back.
  const mine: ChatMessage[] = JSON.parse(JSON.stringify(messages.map(persistable)))
  const kept = withOtherTab(previous?.messages ?? [], mine).slice(-limits.messages)
  if (previous && JSON.stringify(previous.messages) === JSON.stringify(kept) && JSON.stringify(previous.pending ?? null) === JSON.stringify(pending ?? null)) return previous
  const stats = summarize(messages)
  const title = previous?.title ?? titleFrom(messages)
  return {
    id,
    title,
    icon: previous?.icon ?? inferIcon(title),
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
    // A restored conversation holds only its capped tail — the counts never go backwards.
    draftedCount: Math.max(previous?.draftedCount ?? 0, stats.drafted),
    addedCount: Math.max(previous?.addedCount ?? 0, stats.added),
    questions: Math.max(previous?.questions ?? 0, stats.questions),
    messages: kept,
    ...(pending ? { pending: { ...pending, context: { ...pending.context } } } : {}),
  }
}

/**
 * The same conversation can be open in two tabs, and each records its own copy: what the other tab said since is
 * kept, where it was said. It used to be written over.
 */
function withOtherTab(recorded: ChatMessage[], mine: ChatMessage[]): ChatMessage[] {
  const known = new Set(mine.map((message) => message.id))
  // Before the first message both have: the older part of a long conversation, which this tab was not given.
  const first = recorded.findIndex((message) => known.has(message.id))
  if (first < 0) return mine
  const theirs = new Map<string, ChatMessage[]>()
  let after = recorded[first]!.id
  for (const message of recorded.slice(first)) {
    if (known.has(message.id)) after = message.id
    else theirs.set(after, [...(theirs.get(after) ?? []), message])
  }
  return mine.flatMap((message) => [message, ...(theirs.get(message.id) ?? [])])
}

const noun = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export function subtitleFor(conversation: HistoryConversation): string {
  if (conversation.addedCount > 0) return `${noun(conversation.addedCount, 'widget', 'widgets')} added`
  if (conversation.draftedCount > 0) return `${noun(conversation.draftedCount, 'widget', 'widgets')} drafted`
  return noun(conversation.questions, 'question', 'questions')
}

/** Puts `record` in its place — newest activity first, at most `limits.conversations` kept. */
export function upsert(
  list: HistoryConversation[],
  record: HistoryConversation,
  limits: HistoryLimits = HISTORY_LIMITS,
): HistoryConversation[] {
  return [record, ...list.filter((conversation) => conversation.id !== record.id)]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, limits.conversations)
}

const sizeOf = (list: HistoryConversation[]) => JSON.stringify(list).length

/** `list` without its oldest conversation that isn't `keepId`; null when only `keepId` is left. */
export function dropOldest(list: HistoryConversation[], keepId?: string): HistoryConversation[] | null {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (list[i]?.id !== keepId) return list.filter((_, index) => index !== i)
  }
  return null
}

/**
 * Drops the oldest conversations until the list fits `bytes`. `keepId` (the live thread) goes last;
 * if it alone is still too big its oldest messages go, and a thread that cannot fit at all is dropped.
 */
export function fitToBudget(list: HistoryConversation[], bytes: number, keepId?: string): HistoryConversation[] {
  let next = list
  while (next.length && sizeOf(next) > bytes) {
    const dropped = dropOldest(next, keepId)
    if (dropped) {
      next = dropped
      continue
    }
    const only = next[0]!
    if (only.messages.length <= 2) return []
    next = [{ ...only, messages: only.messages.slice(Math.ceil(only.messages.length / 2)) }]
  }
  return next
}

export interface StorageLike {
  setItem(key: string, value: string): void
}

/** The list all accounts shared, taken over by `accountId` once: it keeps what it has of its own as well. */
export function adoptShared(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>, accountId: string): void {
  const shared = parseHistory(storage.getItem(SHARED_HISTORY_KEY))
  if (shared.length) {
    const own = parseHistory(storage.getItem(historyKey(accountId)))
    persistList(storage, shared.reduce((list, record) => (list.some(({ id }) => id === record.id) ? list : upsert(list, record)), own), historyKey(accountId))
  }
  storage.removeItem(SHARED_HISTORY_KEY)
}

/** True for the errors browsers throw when storage is FULL — and only those. */
export function isQuotaError(error: unknown): boolean {
  const e = error as { name?: string; code?: number } | null
  return !!e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014)
}

/**
 * Writes `list` within its size budget and returns what is held afterwards. Only a full storage drops the
 * oldest conversation (never `keepId`) and retries — the quota is shared with the rest of the app — and only
 * a write that succeeds adopts the shorter list. Any other failure (storage blocked, private mode), or a
 * storage too full for even the live conversation, forgets nothing: the list stays in memory and the write
 * is given up quietly.
 */
export function persistList(
  storage: StorageLike | null,
  list: HistoryConversation[],
  key: string,
  keepId?: string,
  bytes: number = HISTORY_LIMITS.bytes,
  /** The write was given up: what is held is in memory only. */
  onRefused?: () => void,
): HistoryConversation[] {
  const fitted = fitToBudget(list, bytes, keepId)
  if (!storage) return fitted
  let attempt = fitted
  for (;;) {
    try {
      storage.setItem(key, JSON.stringify(attempt))
      return attempt
    } catch (error) {
      if (!isQuotaError(error)) {
        onRefused?.()
        return fitted
      }
      const dropped = dropOldest(attempt, keepId)
      // Nothing fits even alone: the write never happened, so nothing is forgotten — the next write that
      // does succeed must not erase conversations that were only evicted from an attempt.
      if (!dropped) {
        onRefused?.()
        return fitted
      }
      attempt = dropped
    }
  }
}

function isMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== 'object') return false
  const message = value as Partial<ChatMessage>
  return (
    typeof message.id === 'string'
    && (message.role === 'user' || message.role === 'assistant')
    && typeof message.text === 'string'
  )
}

const isPlain = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const isCard = (value: unknown): boolean => isPlain(value) && typeof value.type === 'string' && isPlain(value.props)

/** A part that can be drawn: of a kind there is, and holding what that kind reads. */
function isSound(component: ChatComponent): boolean {
  if (!isPlain(component) || !COMPONENT_TYPES.has(component.type) || !isPlain(component.props)) return false
  const props = component.props as Record<string, unknown>
  if (component.type === 'widgetDraftSet') return Array.isArray(props.drafts) && props.drafts.every((draft) => isPlain(draft) && typeof draft.metricId === 'string')
  if (component.type === 'intentCards') return (props.cards === undefined || (Array.isArray(props.cards) && props.cards.every(isCard))) && (props.quickReplies === undefined || (Array.isArray(props.quickReplies) && props.quickReplies.every(isPlain)))
  if (component.type === 'catalogDraft') return isPlain(props.draft) && Array.isArray(props.keys) && isPlain(props.target)
  if (component.type === 'catalogGate') return isPlain(props.wallet)
  return true
}

/** A message with the parts of it that can be drawn. One damaged part used to empty the whole panel, its Close button included. */
function sound(message: ChatMessage): ChatMessage {
  if (message.componentData === undefined) return message
  const { componentData, ...rest } = message
  const kept = Array.isArray(componentData) ? componentData.filter(isSound) : []
  return kept.length ? { ...rest, componentData: kept } : rest
}

function isConversation(value: unknown): value is HistoryConversation {
  if (!value || typeof value !== 'object') return false
  const c = value as Partial<HistoryConversation>
  return (
    typeof c.id === 'string'
    && typeof c.title === 'string'
    && typeof c.updatedAt === 'number'
    && typeof c.createdAt === 'number'
    && Array.isArray(c.messages)
    && c.messages.every(isMessage)
    && (c.pending === undefined || (typeof c.pending === 'object' && c.pending !== null && typeof c.pending.intent === 'string' && typeof c.pending.slot === 'string' && typeof c.pending.context === 'object'))
  )
}

/** A stored list, newest first — anything that isn't a well-formed conversation is dropped, never thrown on. */
export function parseHistory(raw: string | null): HistoryConversation[] {
  if (!raw) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return value
      .filter(isConversation)
      .map((c) => ({ ...c, messages: c.messages.map(sound), icon: c.icon ?? 'sparkles', draftedCount: c.draftedCount ?? 0, addedCount: c.addedCount ?? 0, questions: c.questions ?? 0 }))
      .sort((a, b) => b.updatedAt - a.updatedAt)
  } catch {
    return []
  }
}

/** Today / Yesterday / Last 7 days / Older, by local calendar day of last activity. */
export function groupConversations(list: HistoryConversation[], now: Date = new Date()): GroupedHistory {
  const startOfToday = new Date(now)
  startOfToday.setHours(0, 0, 0, 0)
  const startOfYesterday = new Date(startOfToday)
  startOfYesterday.setDate(startOfYesterday.getDate() - 1)
  const sevenDaysAgo = new Date(startOfToday)
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  const groups: GroupedHistory = { today: [], yesterday: [], lastWeek: [], older: [] }
  for (const conversation of list) {
    if (conversation.updatedAt >= startOfToday.getTime()) groups.today.push(conversation)
    else if (conversation.updatedAt >= startOfYesterday.getTime()) groups.yesterday.push(conversation)
    else if (conversation.updatedAt >= sevenDaysAgo.getTime()) groups.lastWeek.push(conversation)
    else groups.older.push(conversation)
  }
  return groups
}
