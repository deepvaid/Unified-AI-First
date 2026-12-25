// The visitor's name: who is using this browser. The prototype is opened by people seeing Maropost for
// the first time, so the name comes from a stranger. It is checked here on every way in (typed, a
// `?name=` link, the browser's storage) and is only ever shown as text. Pure: the storage is passed in,
// so node:test runs this (tests/visitor/visitorName.test.ts).

/** Where the browser keeps the name. */
export const VISITOR_NAME_KEY = 'mp_demo_visitor_name'
export const VISITOR_NAME_MAX = 30

/** What a visitor without a name is called in a greeting ("Hi there"), and on their profile. */
export const GUEST_FIRST_NAME = 'there'
export const GUEST_DISPLAY_NAME = 'Guest'

export type NameStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

// Letters of any script with their combining marks (a name in Devanagari or Thai is letters and marks),
// spaces, hyphens, apostrophes (a phone types the curly one) and periods. Nothing that could be markup.
const ALLOWED = /^[\p{L}\p{M} .'’-]+$/u
const LETTER = /\p{L}/u

const tidy = (raw: string): string => raw.trim().replace(/\s+/g, ' ')

/** What to tell someone about the name they typed, or null when it is empty or fine. */
export function visitorNameError(raw: string): string | null {
  const name = tidy(raw)
  if (!name) return null
  if ([...name].length > VISITOR_NAME_MAX) return `Keep it to ${VISITOR_NAME_MAX} characters or fewer.`
  if (!ALLOWED.test(name)) return 'Use letters, spaces, hyphens, apostrophes and periods only.'
  if (!LETTER.test(name)) return 'Add at least one letter.'
  return null
}

/** The name as it is kept (trimmed, single spaces), or null when it cannot be used. */
export function normalizeVisitorName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const name = tidy(raw)
  return name && visitorNameError(name) === null ? name : null
}

const TITLE = /^(?:mr|mrs|ms|miss|mx|dr|prof|sir|madam|rev|st)\.?$/i

/** "Sarah Connor" → "Sarah", "Dr. Sarah Connor" → "Sarah". A greeting says one word, so a link cannot put a sentence in it. */
export function firstNameOf(name: string): string {
  const words = tidy(name).split(' ').filter((word) => LETTER.test(word))
  return words.find((word) => !TITLE.test(word)) ?? words[0] ?? ''
}

/** How many letters apart two words are. */
function lettersApart(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]!
}

/** "Not you?" is for someone else at the same screen, and for a name that was misspelt: "Sara" and "Sarah" are one person. */
export function samePerson(before: string, after: string): boolean {
  const [a, b] = [firstNameOf(before).toLocaleLowerCase(), firstNameOf(after).toLocaleLowerCase()]
  return lettersApart(a, b) <= Math.max(a.length, b.length) / 4
}

/** "Sarah Connor" → "SC", "Sarah" → "S", "d'Arcy" → "D". Empty for an empty name. */
export function initialsOf(name: string): string {
  return tidy(name)
    .split(' ')
    .map((word) => LETTER.exec(word)?.[0] ?? '')
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toLocaleUpperCase()
}

/** The saved name, checked again: storage can be edited by hand. Null when there is none. */
export function readVisitorName(storage: NameStorage | null | undefined): string | null {
  try {
    return normalizeVisitorName(storage?.getItem(VISITOR_NAME_KEY))
  } catch {
    return null
  }
}

/** Keeps the name, or forgets it when given null. A browser that blocks storage keeps nothing. */
export function writeVisitorName(storage: NameStorage | null | undefined, name: string | null): void {
  try {
    if (name === null) storage?.removeItem(VISITOR_NAME_KEY)
    else storage?.setItem(VISITOR_NAME_KEY, name)
  } catch {
    // Blocked or full: the name lives in memory for this page.
  }
}
