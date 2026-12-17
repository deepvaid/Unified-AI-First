// The account's three global suppression lists, with the counts live shows.
export interface SuppressionList {
  id: number
  name: string
  contacts: number
}

export const suppressionLists: SuppressionList[] = [
  { id: 1, name: 'Do Not Mail List', contacts: 84 },
  { id: 2, name: 'Brands Do Not Mail List', contacts: 0 },
  { id: 3, name: 'Do Not SMS List', contacts: 36 },
]
