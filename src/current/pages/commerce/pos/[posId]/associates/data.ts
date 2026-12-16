// Sample associates for the POS channel editor's Associates tab: 34 fictional people, a few without a name,
// one active, as live. Deterministic (kit/seed.ts).
import { ago, people } from '../../../../../kit/seed'

export interface AssociateRow {
  id: number
  name: string
  active: boolean
  created: number
  updated: number
}

export const associateRows: AssociateRow[] = people(34, 12).map((p, i) => {
  const created = ago(130 - i * 3, i * 17)
  return {
    id: 900 + i,
    name: i % 3 === 2 || i > 24 ? '' : p.name,
    active: i === 3 || i === 11 || i === 20,
    created: created.getTime(),
    updated: ago(Math.max(1, 120 - i * 4 - (i % 5) * 9), i * 11).getTime(),
  }
})
