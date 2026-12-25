// When a store's products last went to Merchandise Cloud, and whether that works: the one rule behind
// every Merchandising page (store selection, Overview, Product sync, Connection & sync). Sample data: a
// store whose connection works syncs by itself, every hour and in full every night, so its times are
// worked out from the clock; a store whose sync fails keeps the last one that worked.
// Pure — tests/merchandising/syncHealth.test.ts.
import { hashOf } from '../marketplace/random.ts'

export interface StoreSync {
  channelId: string
  /** Whether its syncs come through. */
  works: boolean
  /** The last sync it has on record: when it was connected, or one the merchant asked for. */
  recordedAt?: string
}

const HOUR = 3_600_000

/** The last sync and the last full sync, as ISO times; undefined for a store that never synced. */
export function lastSyncs({ channelId, works, recordedAt }: StoreSync, now: number): { last?: string; full?: string } {
  const recorded = Date.parse(recordedAt ?? '')
  if (Number.isNaN(recorded)) return {}
  const at = (time: number): string => new Date(Math.min(now, Math.max(recorded, time))).toISOString()
  // Each store has its own minute of the hour.
  const minute = hashOf(`${channelId}:sync`) % 60
  const night = new Date(now)
  night.setHours(2, minute, 0, 0)
  if (night.getTime() > now) night.setDate(night.getDate() - 1)
  if (!works) return { last: at(recorded), full: at(recorded) }
  const hourly = Math.floor((now - minute * 60_000) / HOUR) * HOUR + minute * 60_000
  return { last: at(hourly), full: at(night.getTime()) }
}

export type PipelineStage = 'Feed pull' | 'Webhooks' | 'Active sync' | 'Search engine'

/** What each stage of the pipeline does while syncs work, and while they fail: search goes on with what it has. */
export function pipelineOf(works: boolean): { stage: PipelineStage; status: 'Active' | 'Error' | 'Paused' }[] {
  return [
    { stage: 'Feed pull', status: works ? 'Active' : 'Error' },
    { stage: 'Webhooks', status: 'Active' },
    { stage: 'Active sync', status: works ? 'Active' : 'Paused' },
    { stage: 'Search engine', status: 'Active' },
  ]
}

// ── Products that did not make it ──────────────────────────────────────────

/** failed: syncs do not come through. late: none for a day. missing: a tenth of the products or more is not in search. */
export type SyncState = 'healthy' | 'missing' | 'late' | 'failed'

const LATE_AFTER = 24 * HOUR
/** The share of a store's products that may be missing before it is said on every page. */
export const MISSING_SHARE = 0.1

export function syncStateOf(sync: { works: boolean; last?: string; indexed: number; expected: number }, now: number): SyncState {
  if (!sync.works) return 'failed'
  if (sync.last && now - Date.parse(sync.last) > LATE_AFTER) return 'late'
  return sync.expected > 0 && (sync.expected - sync.indexed) / sync.expected >= MISSING_SHARE ? 'missing' : 'healthy'
}

export type LossReason = 'no_answer' | 'no_image' | 'no_price'

export interface LostProduct {
  productId: string
  reason: LossReason
}

/** Why a product is not in search, and what brings it back, on a store run in `platform`. */
export function lossText(reason: LossReason, platform: string): { why: string; next: string } {
  switch (reason) {
    case 'no_answer': return { why: `${platform} stopped answering three times, so the hourly syncs skip it`, next: 'Sync now reads it again' }
    case 'no_image': return { why: 'It has no image', next: `Add an image in ${platform}; the next sync picks it up` }
    case 'no_price': return { why: 'It has no price', next: `Add a price in ${platform}; the next sync picks it up` }
  }
}

/** A sample store whose sync broke off yesterday afternoon: what it lost. */
export interface SyncIncident {
  lost: LostProduct[]
}

export const SAMPLE_INCIDENTS: Readonly<Record<string, SyncIncident>> = {
  'shopify-fashion': {
    lost: [
      { productId: 'fp8', reason: 'no_answer' },
      { productId: 'fp11', reason: 'no_answer' },
      { productId: 'fp14', reason: 'no_answer' },
      { productId: 'fp17', reason: 'no_image' },
      { productId: 'fp19', reason: 'no_answer' },
      { productId: 'fp21', reason: 'no_price' },
      { productId: 'fp23', reason: 'no_answer' },
    ],
  },
}

/** When the sample sync broke off: yesterday at 2:05 in the afternoon. */
export function incidentAt(now: number): Date {
  const at = new Date(now)
  at.setDate(at.getDate() - 1)
  at.setHours(14, 5, 0, 0)
  return at
}

/** What is still missing: a sync asked for since brings back what only the store's silence kept out. */
export const lostNow = (incident: SyncIncident | undefined, syncedSince: boolean): LostProduct[] =>
  (incident?.lost ?? []).filter(({ reason }) => !syncedSince || reason !== 'no_answer')

/** The products in search at the end of each of the last `days` days, today's as they are now. */
export function countHistory(input: { total: number; lostThen: number; indexed: number }, now: number, days = 14): { date: Date; count: number }[] {
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(now)
    date.setDate(date.getDate() - (days - 1 - index))
    const ago = days - 1 - index
    return { date, count: ago === 0 ? input.indexed : ago === 1 ? input.total - input.lostThen : input.total }
  })
}
