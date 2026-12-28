/**
 * What the browser keeps of an account's campaigns, journeys, email contents and folders, so one that was
 * made, changed or deleted here is still that way after a refresh. Each kind has its own record:
 * `mp.<kind>.v1:<accountId>`.
 *
 * Only what differs from the samples is kept: a new row whole, a changed sample as the fields that
 * changed, a deleted sample as its number. The samples are dated from today, so a sample that was only
 * renamed or moved to a folder keeps following today, and one that was scheduled again keeps its date.
 *
 * Pure: `node --test` runs it (`npm run test:marketing`). Everything read back is checked again: storage
 * can hold an older shape or be edited by hand.
 */
import type { AbSplitGroup, Campaign, CampaignDraftInput, CampaignMetrics, CampaignOptimizations, CampaignRecurringSchedule, Journey } from '../stores/useCampaigns'
import type { DataJourney } from '../stores/useDataJourneys'
import type { ContentItem } from '../stores/useContent'
import { EMAIL_BLOCK_TYPES, type EmailBlock } from './emailBlocks.ts'
import type { FlowNode, JourneySettings } from '../stores/journeyFlowData'
import type { Folder } from '../stores/useFolders'
import type { SmsCampaign } from '../stores/useSms'

export type MarketingStorage = Pick<Storage, 'getItem' | 'setItem'>
export type MarketingKind = 'campaigns' | 'journeys' | 'sms-campaigns' | 'data-journeys' | 'contents' | 'folders'

export const marketingKey = (kind: MarketingKind, accountId: string): string => `mp.${kind}.v1:${accountId}`

/** A journey as it is kept: with its flow. */
export type WithFlow<T> = T & { flow: FlowNode[] }

// ── Checks on what is read back ──────────────────────────────────────────────

type Check = (value: unknown) => boolean
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const text: Check = (v) => typeof v === 'string'
const number: Check = (v) => typeof v === 'number' && Number.isFinite(v)
const flag: Check = (v) => typeof v === 'boolean'
const oneOf = (...values: unknown[]): Check => (v) => values.includes(v)
const optional = (check: Check): Check => (v) => v === undefined || check(v)
const orNull = (check: Check): Check => (v) => v === null || check(v)
const listOf = (check: Check): Check => (v) => Array.isArray(v) && v.every(check)
/** Every field of T named, so a field added to a type can't be forgotten here. */
const shape = <T>(fields: { [K in keyof Required<T>]: Check }) =>
  (v: unknown): v is T => isObject(v) && Object.entries<Check>(fields).every(([key, check]) => check(v[key]))

const isConfig = shape<CampaignDraftInput>({
  kind: oneOf('email', 'ab_email'), name: text, subject: text, subjectB: optional(text), preheader: text, tag: text,
  audienceSummary: text, audienceNames: optional(listOf(text)), audienceContacts: optional(text),
  audienceListIds: listOf(number), audienceSegmentIds: listOf(number), audienceTableIds: listOf(number),
  brand: text, senderName: text, senderEmail: text, replyTo: text, language: text, address: text,
  suppressListIds: listOf(number), suppressJourneyIds: listOf(number), suppressSegmentIds: listOf(number), suppressSecureListIds: listOf(number),
  contentId: orNull(number), showPreviewLink: flag, dynamicPreview: flag, spamCheckResult: orNull(text),
  scheduleType: oneOf('now', 'scheduled'), scheduleDate: orNull(text), scheduleTime: orNull(text), timezone: text,
  optimizations: shape<CampaignOptimizations>({ sto: flag, tzo: flag, cto: flag, preSend: flag }),
  testSplitPercent: optional(number), winnerCriteria: optional(text),
  scheduleMethod: optional(oneOf('send_now', 'priority', 'tzo', 'sto', 'cto', 'recurring')),
  recurring: optional(shape<CampaignRecurringSchedule>({
    mode: oneOf('day-of-week', 'repeat-every'), days: listOf(text), interval: oneOf('Day', 'Week', 'Month', 'Year'), time: text,
  })),
  spamScore: optional(orNull(number)), winningCriteria: optional(text),
  splitGroups: optional(listOf(shape<AbSplitGroup>({
    id: number, name: text, contentId: orNull(number), subject: text, preheader: text, fromName: text,
    sizePercent: orNull(number), date: text, time: text,
  }))),
})

export const isCampaign = shape<Campaign>({
  id: number, name: text, folderId: orNull(text), status: oneOf('Draft', 'Scheduled', 'Recurring', 'Sending', 'Sent'),
  sentDate: orNull(text), listName: text, changedAt: optional(number),
  metrics: shape<CampaignMetrics>({ sent: number, opens: number, clicks: number, unsubscribes: number, revenue: number }),
  config: optional(isConfig), storeChannelId: optional(text), sentAt: optional(text), contentId: optional(number),
})

const isFlow = listOf(shape<FlowNode>({
  id: text, kind: text, category: oneOf('trigger', 'action', 'filter', 'delay', 'end'), title: text, subtitle: text, icon: text,
  contacts: optional(number), branchLabels: optional(listOf(text)), children: listOf(text), config: isObject, configured: flag,
  detached: optional(flag),
}))

export const isJourney = shape<WithFlow<Journey>>({
  id: number, name: text, trigger: text, status: oneOf('Active', 'Paused', 'Draft'), enrolled: number, completed: number,
  revenue: number, created: text, updatedAt: optional(text), changedAt: optional(number),
  settings: optional(shape<JourneySettings>({ endDate: optional(text), endTime: optional(text), enabled: flag, retrigger: flag })),
  flow: isFlow,
})

export const isDataJourney = shape<WithFlow<DataJourney>>({
  id: number, name: text, status: oneOf('Enabled', 'Disabled', 'Draft'), endDate: text, endTime: text, allowMultiple: flag,
  lastDisabledAt: orNull(text), createdAt: text, updatedAt: text, flow: isFlow,
})

export const isSmsCampaign = shape<SmsCampaign>({
  id: number, name: text, messagePreview: text, audience: text, status: oneOf('Sent', 'Scheduled', 'Sending', 'Draft'),
  sentDate: orNull(text), changedAt: optional(number), sent: number, delivered: number, clicks: number, message: optional(text), fromNumber: optional(text),
  optOutConfirmed: optional(flag), scheduleType: optional(oneOf('now', 'scheduled')),
  scheduleDate: optional(orNull(text)), scheduleTime: optional(orNull(text)), sentAt: optional(text),
})

const isEmailBlock = shape<EmailBlock>({
  id: text, type: oneOf(...EMAIL_BLOCK_TYPES), text, items: listOf(text), alt: text, label: text, url: text,
  height: number, align: oneOf('left', 'center', 'right'), src: optional(text),
})

/** What a content says, when it can be read. */
export const isEmailBlocks = listOf(isEmailBlock) as (value: unknown) => value is EmailBlock[]

/** Its text is not checked here: one kept without it, or with one that can't be read, starts afresh (useContent). */
export const isContentItem = shape<ContentItem>({
  id: number, name: text, editorType: oneOf('Drag & Drop', 'WYSIWYG', 'HTML Code Editor', 'Pull from URL'),
  createdAt: text, updatedAt: text, folderId: orNull(text), archived: flag, usedByCampaigns: number, blocks: () => true,
})

export const isFolder = shape<Folder>({
  id: text, name: text, parentId: orNull(text), scope: text, owner: text, privacy: oneOf('private', 'shared'),
})

// ── Rows against the samples ─────────────────────────────────────────────────

/** Only folders have a text id. */
export interface Row { id: number | string }

export interface KeptRows {
  /** New rows whole; changed samples as their id and the fields that changed. */
  rows: (Row & Record<string, unknown>)[]
  /** Samples that were deleted. */
  removed: Row['id'][]
  /** The highest number given out so far, so that a deleted row's number is not used again. */
  last?: number
}

export function changedRows<T extends Row>(rows: readonly T[], samples: readonly T[]): KeptRows {
  const kept: KeptRows['rows'] = []
  for (const row of rows) {
    const sample = samples.find((s) => s.id === row.id) as Record<string, unknown> | undefined
    const changed = Object.entries(row).filter(([key, value]) => !sample || JSON.stringify(value) !== JSON.stringify(sample[key]))
    if (!sample || changed.length) kept.push({ ...Object.fromEntries(changed), id: row.id })
  }
  return { rows: kept, removed: samples.filter((s) => !rows.some((row) => row.id === s.id)).map((s) => s.id) }
}

/** Today's samples with what was kept in place. New rows come first; one that can't be read is left out. */
export function withKeptRows<T extends Row>(samples: readonly T[], kept: KeptRows, isRow: (value: unknown) => value is T): T[] {
  const byId = new Map(kept.rows.map((row) => [row.id, row]))
  const isSample = new Set(samples.map((s) => s.id))
  return [
    ...[...byId.values()].filter((row) => !isSample.has(row.id)).filter((row): row is T & KeptRows['rows'][number] => isRow(row)),
    ...samples.filter((s) => !kept.removed.includes(s.id)).map((sample) => {
      const row = { ...sample, ...byId.get(sample.id) }
      return isRow(row) ? row : sample
    }),
  ]
}

// ── The record ───────────────────────────────────────────────────────────────

export function readKept(storage: MarketingStorage | undefined, kind: MarketingKind, accountId: string): KeptRows {
  const isId = kind === 'folders' ? text : number
  try {
    const saved = JSON.parse(storage?.getItem(marketingKey(kind, accountId)) ?? '{}') as unknown
    if (!isObject(saved)) return { rows: [], removed: [] }
    return {
      rows: Array.isArray(saved.rows) ? saved.rows.filter((row) => isObject(row) && isId(row.id)) : [],
      removed: Array.isArray(saved.removed) ? saved.removed.filter(isId) : [],
      ...(number(saved.last) ? { last: saved.last as number } : {}),
    }
  } catch {
    return { rows: [], removed: [] }
  }
}

/** False when the browser refused (blocked or full): the caller says so. */
export function writeKept(storage: MarketingStorage | undefined, kind: MarketingKind, accountId: string, kept: KeptRows): boolean {
  if (!storage) return false
  try {
    storage.setItem(marketingKey(kind, accountId), JSON.stringify(kept))
    return true
  } catch {
    return false
  }
}
