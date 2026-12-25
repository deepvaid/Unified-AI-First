// What the browser keeps of an account's segments, so an edit survives a reload. Pure —
// tests/segments/storage.test.ts. Read back with every row checked again: storage can hold an
// older shape or be edited by hand.

import { SEGMENT_CATEGORIES } from './catalog.ts'
import {
  blankCriterion,
  type Segment, type SegmentBuilderModel, type SegmentMatchLogic, type SegmentRule, type StoredCriterion, type StoredRule,
} from './model.ts'

export type SegmentStorage = Pick<Storage, 'getItem' | 'setItem'>

export const SEGMENTS_STORAGE_PREFIX = 'mp.segments.v1'
export const segmentsStorageKey = (accountId: string): string => `${SEGMENTS_STORAGE_PREFIX}:${accountId}`
const lastDeletedKey = (accountId: string): string => `mp.segments.last-deleted.v1:${accountId}`

const LOGICS: SegmentMatchLogic[] = ['all', 'any', 'active']
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

function readCriterion(value: unknown): StoredCriterion | null {
  if (!isObject(value) || !SEGMENT_CATEGORIES.includes(value.category as never)) return null
  const blank = blankCriterion()
  const read = { ...blank } as Record<string, unknown>
  for (const [key, fallback] of Object.entries(blank)) {
    const given = value[key]
    if (Array.isArray(fallback)) read[key] = Array.isArray(given) && given.every((v) => typeof v === 'string') ? [...given] : []
    else if (typeof given === typeof fallback) read[key] = given
  }
  return read as unknown as StoredCriterion
}

function readModel(value: unknown): SegmentBuilderModel | undefined {
  if (!isObject(value) || !Array.isArray(value.rules)) return undefined
  const rules: StoredRule[] = []
  for (const rule of value.rules) {
    if (!isObject(rule) || !Array.isArray(rule.criteria)) return undefined
    const criteria = rule.criteria.map(readCriterion)
    if (criteria.some((c) => c === null)) return undefined
    rules.push({ connector: rule.connector === 'OR' ? 'OR' : 'AND', criteria: criteria as StoredCriterion[] })
  }
  return { includeAllActive: value.includeAllActive === true, rules }
}

function readLegacyRules(value: unknown): SegmentRule[] | undefined {
  if (!Array.isArray(value)) return undefined
  const ok = value.every((r) => isObject(r) && typeof r.id === 'number' && typeof r.matchAll === 'boolean' && Array.isArray(r.criteria)
    && r.criteria.every((c: unknown) => isObject(c) && typeof c.id === 'number'
      && ['category', 'field', 'operator', 'value'].every((k) => typeof c[k] === 'string')))
  return ok ? (value as SegmentRule[]) : undefined
}

function readSegment(value: unknown): Segment | null {
  if (!isObject(value)) return null
  const { id, name, description, count, type, status, lastCalc } = value
  if (typeof id !== 'number' || typeof name !== 'string' || typeof description !== 'string' || typeof count !== 'number'
    || typeof type !== 'string' || typeof status !== 'string' || typeof lastCalc !== 'string') return null
  const segment: Segment = { id, name, description, count, type, status, lastCalc }
  if (LOGICS.includes(value.matchLogic as SegmentMatchLogic)) segment.matchLogic = value.matchLogic as SegmentMatchLogic
  const rules = readLegacyRules(value.rules)
  if (rules) segment.rules = rules
  const nextGen = readModel(value.nextGen)
  if (nextGen) segment.nextGen = nextGen
  return segment
}

/**
 * The account's kept segments. Null when nothing readable is kept — the store then starts from the
 * samples. An empty list that was kept (every segment deleted) stays empty.
 */
export function readSegments(storage: SegmentStorage | null | undefined, accountId: string): Segment[] | null {
  try {
    const raw = storage?.getItem(segmentsStorageKey(accountId))
    if (!raw) return null
    const saved = JSON.parse(raw) as unknown
    if (!Array.isArray(saved)) return null
    if (saved.length === 0) return []
    const segments = saved.map(readSegment).filter((s): s is Segment => s !== null)
    return segments.length > 0 ? segments : null
  } catch {
    return null
  }
}

export function writeSegments(storage: SegmentStorage | null | undefined, accountId: string, segments: Segment[]): void {
  try {
    storage?.setItem(segmentsStorageKey(accountId), JSON.stringify(segments))
  } catch {
    // Blocked or full: the segments live in memory for this page.
  }
}

/** The highest number a deleted segment had; 0 when none was. Campaigns point at a segment by its number, so it is not given again. */
export function readLastDeleted(storage: SegmentStorage | null | undefined, accountId: string): number {
  try {
    return Number(storage?.getItem(lastDeletedKey(accountId))) || 0
  } catch {
    return 0
  }
}

export function noteDeleted(storage: SegmentStorage | null | undefined, accountId: string, id: number): void {
  try {
    storage?.setItem(lastDeletedKey(accountId), String(Math.max(id, readLastDeleted(storage, accountId))))
  } catch {
    // Blocked or full, as above.
  }
}
