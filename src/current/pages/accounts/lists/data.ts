// Contact Lists' sample rows: the account has one list, as live.
export interface ListRow {
  id: number
  name: string
  emailSubscribers: number
  smsSubscribers: number
  revenue: number
}

export const listRows: ListRow[] = [
  { id: 1, name: 'Newsletter', emailSubscribers: 1, smsSubscribers: 1, revenue: 0 },
]
