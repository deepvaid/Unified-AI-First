import { ago, liveDateTime } from '../../../kit/seed'

export interface FeedRow {
  id: number
  name: string
  updatedAt: string
  createdAt: string
}

const NAMES = ['weekly-products', 'blog-latest', 'store-offers', 'event-calendar', 'new-arrivals']

// Fictional sample feeds: live's account has none (see Deviations in the spec).
export const feedRows: FeedRow[] = NAMES.map((name, i) => ({
  id: i + 1,
  name,
  updatedAt: liveDateTime(ago(2 + i * 3, 0)),
  createdAt: liveDateTime(ago(40 + i * 11, 0)),
}))

export const DAYS: string[] = ['Every day', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const HOURS: string[] = Array.from({ length: 24 }, (_, h) => {
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${hour12}:00 ${h < 12 ? 'AM' : 'PM'}`
})
