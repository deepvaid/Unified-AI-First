// Landing Pages' sample rows. The live account has none; these follow the older field notes
// (docs/rebuild/landing-pages/AUDIT.md), with today's columns.
import { ago, liveDateTime } from '../../../kit/seed'

export const EDITOR_TYPES = ['All', 'WYSIWYG', 'Drag & Drop (Legacy)', 'Drag & Drop'] as const
export type EditorType = Exclude<(typeof EDITOR_TYPES)[number], 'All'>
export type DomainStatus = 'Verified' | 'Unverified'

export interface PageRow {
  id: number
  name: string
  editorType: EditorType
  domainStatus: DomainStatus
  publishAt: string
  expireAt: string
  updatedAt: string
}

const NAMES: [string, EditorType, DomainStatus][] = [
  ['Holiday Gift Guide', 'Drag & Drop', 'Verified'],
  ['Winter Helmet Launch', 'Drag & Drop', 'Verified'],
  ['Loyalty Signup', 'WYSIWYG', 'Unverified'],
  ['Spring Sale 2026', 'Drag & Drop (Legacy)', 'Unverified'],
  ['Scooter Care Webinar', 'WYSIWYG', 'Verified'],
]

export const pageRows: PageRow[] = NAMES.map(([name, editorType, domainStatus], i) => ({
  id: 4001 + i,
  name,
  editorType,
  domainStatus,
  publishAt: liveDateTime(ago(20 + i * 7, 330)),
  expireAt: liveDateTime(ago(-(40 + i * 11), 330)),
  updatedAt: liveDateTime(ago(1 + i * 4, 75)),
}))
