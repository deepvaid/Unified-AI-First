// Contact Tags' sample rows: live holds one tag, named like an email (fictional here), and the shop's
// other tags, added so the folders have something to file (fictional).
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
  { id: 2, name: 'E-bike interest', contacts: 214, updatedAt: ago(3, 95), createdAt: ago(88, 40) },
  { id: 3, name: 'Scooter commuters', contacts: 167, updatedAt: ago(6, 20), createdAt: ago(74, 110) },
  { id: 4, name: 'Helmet buyers', contacts: 92, updatedAt: ago(9, 155), createdAt: ago(63, 15) },
  { id: 5, name: 'Store pop-up 2026', contacts: 58, updatedAt: ago(12, 70), createdAt: ago(35, 200) },
  { id: 6, name: 'Website signup', contacts: 431, updatedAt: ago(1, 45), createdAt: ago(120, 60) },
  { id: 7, name: 'Service plan', contacts: 76, updatedAt: ago(18, 130), createdAt: ago(97, 85) },
]
