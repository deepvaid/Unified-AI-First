// Journeys' rows: four sample journeys shaped like the live list (docs/current-app/specs/journeys.md).
import { ago, liveDateTime } from '../../../kit/seed'

export interface JourneyRow {
  id: number
  name: string
  enabled: boolean
  draft: boolean
  contacts: number
  activeContacts: number
  items: number
  createdAt: string
  updatedAt: string
  /** Days since the last change, for "Recently Modified". */
  age: number
}

const make = (id: number, name: string, enabled: boolean, contacts: number, items: number, created: number, updated: number): JourneyRow => ({
  id,
  name,
  enabled,
  draft: items === 0,
  contacts,
  activeContacts: 0,
  items,
  createdAt: liveDateTime(ago(created, 90)),
  updatedAt: liveDateTime(ago(updated, 90)),
  age: updated,
})

export const journeyRows: JourneyRow[] = [
  make(1, 'Test1', false, 0, 0, 4, 4),
  make(2, 'Abandoned cart campaign created for the shop: storefront', true, 0, 3, 85, 51),
  make(3, 'Abandoned cart campaign created for the shop: Point of Sale', true, 4, 3, 120, 120),
  make(4, 'Abandoned cart campaign created for the shop: Default', true, 0, 3, 130, 130),
]

/** The live status select, in its order. */
export const STATUS_OPTIONS = ['All', 'Recently Modified', 'Draft', 'Enabled', 'Disabled'] as const
export type StatusOption = (typeof STATUS_OPTIONS)[number]

export function matches(row: JourneyRow, option: StatusOption): boolean {
  switch (option) {
    case 'All': return true
    case 'Recently Modified': return row.age <= 60
    case 'Draft': return row.draft
    case 'Enabled': return row.enabled
    case 'Disabled': return !row.enabled
  }
}
