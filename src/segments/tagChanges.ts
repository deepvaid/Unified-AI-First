// A tag put on many contacts at once, or taken off them: who really got it, so that it can be taken back exactly. The demo
// company's contacts are made again on every load, so what was changed today is kept in the browser and put on them again;
// tomorrow they are as they came. Pure — tests/segments/tagChanges.test.ts.

export interface TagChange {
  /** What takes it back names it by this. */
  id: string
  /** The account someone signed up for; '' for the demo company, whose contacts all its accounts share. */
  account: string
  tag: string
  /** Put on, or taken off. */
  on: boolean
  /** The tag was not one of the account's before. */
  isNew?: true
  /** The day it was done, yyyy-mm-dd: it is kept, and can be taken back, until that day is over. */
  day: string
  /** The contacts it changed, packed: 45,000 numbers would not fit in the browser's storage for long. */
  who: string
  count: number
}

/** Contact numbers as one bit each. */
export function packIds(ids: readonly number[]): string {
  const bytes = new Uint8Array(Math.floor(ids.reduce((most, id) => Math.max(most, id), 0) / 8) + 1)
  for (const id of ids) bytes[id >> 3]! |= 1 << (id & 7)
  let text = ''
  for (const byte of bytes) text += String.fromCharCode(byte)
  return btoa(text)
}
export function unpackIds(packed: string): number[] {
  let text: string
  try { text = atob(packed) } catch { return [] }
  const ids: number[] = []
  for (let at = 0; at < text.length; at++) {
    const byte = text.charCodeAt(at)
    for (let bit = 0; byte >> bit; bit++) if ((byte >> bit) & 1) ids.push(at * 8 + bit)
  }
  return ids
}

/** What the browser kept is checked again: it can hold an older shape, or be edited by hand. */
export const isTagChanges = (value: unknown): value is TagChange[] => Array.isArray(value) && value.every((change: Partial<TagChange> | null) =>
  !!change && [change.id, change.account, change.tag, change.day, change.who].every((text) => typeof text === 'string') && typeof change.on === 'boolean' && Number.isInteger(change.count))
