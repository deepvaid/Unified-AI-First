// Draft Orders' rows: 19 sample drafts, the live count. Fictional (kit/seed.ts).
import { ago, money, person } from '../../../../kit/seed'

export interface DraftRow {
  id: number
  number: number
  contactId: number
  contact: string
  channel: string
  total: string
  /** When it was added, for sorting; shown in the live date format. */
  added: number
}

export const DRAFT_TOTAL = 19

export const draftRows: DraftRow[] = Array.from({ length: DRAFT_TOTAL }, (_, i) => {
  const p = person((i * 5) % 12)
  return {
    id: 9_400 + (DRAFT_TOTAL - i) * 4,
    number: 100 - i * 3 - (i % 2),
    contactId: p.id,
    contact: p.email,
    channel: 'POS',
    total: money(60 + ((i * 7919) % 480_000) / 100),
    added: ago(i * 0.9, i * 37).getTime(),
  }
})
