// The Do Not Mail List's 84 unsubscribed emails, newest first. Fictional (kit/seed.ts).
import { ago, liveDateTime, person } from '../../../kit/seed'

export interface Unsubscriber {
  id: number
  email: string
  createdAt: string
}

export const LIST_NAME = 'Do Not Mail List'

export const initialUnsubscribers: Unsubscriber[] = Array.from({ length: 84 }, (_, i) => ({
  id: i + 1,
  email: person(i + 40).email,
  createdAt: liveDateTime(ago(i * 0.7, i * 23)),
}))
