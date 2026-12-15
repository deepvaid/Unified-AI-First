// Data Journeys' rows. The live account has none, so these are sample journeys in the layout the older
// field notes record (docs/rebuild/data-journeys/AUDIT.md §1).
import { ago, liveDateTime } from '../../../kit/seed'

export interface JourneyRow {
  id: number
  name: string
  enabled: boolean
  draft: boolean
  instances: number
  updatedAt: string
  createdAt: string
  /** Days since the last change, for "Recently Modified". */
  age: number
}

export const STATUS_OPTIONS = ['All', 'Recently Modified', 'Draft', 'Enabled', 'Disabled'] as const
export type StatusOption = (typeof STATUS_OPTIONS)[number]

const NAMES: [string, boolean, boolean, number][] = [
  ['Nightly order export', true, false, 42],
  ['Weekly contact import', true, false, 8],
  ['Campaign sent report', false, false, 30],
  ['Holiday list upload', false, true, 0],
  ['Monthly secure list refresh', true, false, 2],
  ['Warehouse FTP sync', false, false, 5],
]

export const journeyRows: JourneyRow[] = NAMES.map(([name, enabled, draft, instances], i) => ({
  id: 900 + i,
  name,
  enabled,
  draft,
  instances,
  age: i * 4 + 1,
  updatedAt: liveDateTime(ago(i * 4 + 1, 90)),
  createdAt: liveDateTime(ago(40 + i * 11, 30)),
}))

export function matches(row: JourneyRow, status: StatusOption): boolean {
  if (status === 'Draft') return row.draft
  if (status === 'Enabled') return row.enabled
  if (status === 'Disabled') return !row.enabled && !row.draft
  if (status === 'Recently Modified') return row.age <= 14
  return true
}
