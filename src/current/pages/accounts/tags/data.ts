// Contact Tags' sample row: live holds one tag, named like an email (fictional here).
import { ago } from '../../../kit/seed'

export interface TagRow {
  id: number
  name: string
  contacts: number
  updatedAt: Date
  createdAt: Date
}

export const tagRows: TagRow[] = [
  { id: 1, name: 'sample.tag@example.com', contacts: 0, updatedAt: ago(41, 0), createdAt: ago(41, 0) },
]
