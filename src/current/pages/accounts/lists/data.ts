// Contact Lists' sample rows: the lists the Import dialog offers (contacts/data.ts CONTACT_LISTS),
// and the shop's other lists. Fictional; subscribers are out of the account's 750 contacts.
export interface ListRow {
  id: number
  name: string
  emailSubscribers: number
  smsSubscribers: number
  revenue: number
  /** When the list last changed, in days before the sample today (the dashboard's Recent Updated Lists). */
  updatedDaysAgo: number
}

export const listRows: ListRow[] = [
  { id: 1, name: 'Newsletter', emailSubscribers: 612, smsSubscribers: 214, revenue: 18240, updatedDaysAgo: 1 },
  { id: 2, name: 'VIP customers', emailSubscribers: 48, smsSubscribers: 41, revenue: 21960, updatedDaysAgo: 3 },
  { id: 3, name: 'Spring sale 2026', emailSubscribers: 230, smsSubscribers: 96, revenue: 9875, updatedDaysAgo: 6 },
  { id: 4, name: 'Store sign-ups', emailSubscribers: 175, smsSubscribers: 132, revenue: 4310, updatedDaysAgo: 2 },
  { id: 5, name: 'E-bike owners', emailSubscribers: 141, smsSubscribers: 58, revenue: 12480, updatedDaysAgo: 12 },
  { id: 6, name: 'Service reminders', emailSubscribers: 203, smsSubscribers: 187, revenue: 2715, updatedDaysAgo: 9 },
  { id: 7, name: 'Black Friday 2026', emailSubscribers: 388, smsSubscribers: 149, revenue: 16320, updatedDaysAgo: 19 },
  { id: 8, name: 'Abandoned cart', emailSubscribers: 97, smsSubscribers: 0, revenue: 3190, updatedDaysAgo: 41 },
]
