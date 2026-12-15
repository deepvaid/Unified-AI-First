// Segments' sample rows: the account has one, as live. Fictional (kit/seed.ts).
import { ago, liveDateTime } from '../../../kit/seed'

export type Builder = 'Next Gen' | 'Legacy'

export interface SegmentRow {
  id: number
  name: string
  builder: Builder
  contacts: number
  createdAt: string
  updatedAt: string
}

export const BUILDER_OPTIONS = ['All', 'Builder (Legacy)', 'Builder (Next Gen)'] as const
export type BuilderOption = (typeof BUILDER_OPTIONS)[number]

export const segmentRows: SegmentRow[] = [
  { id: 1, name: 'Recent buyers', builder: 'Next Gen', contacts: 105, createdAt: liveDateTime(ago(41, 0)), updatedAt: liveDateTime(ago(41, 0)) },
]

export const matches = (row: SegmentRow, option: BuilderOption) =>
  option === 'All' || (option === 'Builder (Legacy)' ? row.builder === 'Legacy' : row.builder === 'Next Gen')
