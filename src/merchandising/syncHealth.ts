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
