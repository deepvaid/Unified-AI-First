// Gift Cards' sample rows: 13 issued cards, as live shows. Fictional (kit/seed.ts).
import { ago, person } from '../../../kit/seed'

export interface GiftCardRow {
  id: number
  code: string
  contact: string | null
  contactId: number
  recipient: string | null
  status: 'Published'
  initial: number
  current: number
  created: number
}

const CODES = ['K7M2', 'D4RB', 'W9T3', 'F6XA', 'L2PN', 'S8VC', 'G5HJ', 'B3YQ', 'QT4B', 'R7DW', 'V3LN', 'Y9EK', 'Z5SA']
const INITIAL = [20, 25, 444, 959.2, 1000, 50, 1000, 2000, 75, 100, 30, 250, 500]
const CURRENT = [0, 15, 444, 959.2, 482.18, 50, 356.24, 602.4, 75, 62.5, 30, 0, 500]

export const giftCardRows: GiftCardRow[] = CODES.map((code, i) => {
  const p = person(i)
  const none = i === 7 || i === 10
  return {
    id: 9100 + i,
    code,
    contact: none ? null : p.email,
    contactId: 5000 + i,
    recipient: none ? null : i === 1 ? person(i + 30).email : p.email,
    status: 'Published',
    initial: INITIAL[i]!,
    current: CURRENT[i]!,
    created: ago(1 + i * 4, i * 137).getTime(),
  }
})
