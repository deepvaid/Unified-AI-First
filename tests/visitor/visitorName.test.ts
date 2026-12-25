import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  VISITOR_NAME_KEY,
  firstNameOf,
  samePerson,
  initialsOf,
  normalizeVisitorName,
  readVisitorName,
  visitorNameError,
  writeVisitorName,
} from '../../src/visitor/visitorName.ts'
import type { NameStorage } from '../../src/visitor/visitorName.ts'

function memoryStorage(seed: Record<string, string> = {}): NameStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(seed))
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  }
}

const blocked: NameStorage = {
  getItem: () => { throw new Error('blocked') },
  setItem: () => { throw new Error('blocked') },
  removeItem: () => { throw new Error('blocked') },
}

test('names people really have are kept, trimmed and with single spaces', () => {
  const table: Array<[string, string]> = [
    ['Sarah', 'Sarah'],
    ['  Priya  ', 'Priya'],
    ['Mary   Anne', 'Mary Anne'],
    ['Jean-Luc', 'Jean-Luc'],
    ["O'Brien", "O'Brien"],
    ['O’Brien', 'O’Brien'], // the apostrophe a phone types
    ['J. R.', 'J. R.'],
    ['Zoë', 'Zoë'],
    ['Łukasz', 'Łukasz'],
    ['प्रिया', 'प्रिया'], // letters and combining marks
    ['美咲', '美咲'],
    ['محمد', 'محمد'],
    ['A', 'A'],
    ['a'.repeat(30), 'a'.repeat(30)],
  ]
  for (const [typed, kept] of table) {
    assert.equal(normalizeVisitorName(typed), kept, typed)
    assert.equal(visitorNameError(typed), null, typed)
  }
})

test('anything that is not a name is refused', () => {
  const refused = [
    '',
    '   ',
    'a'.repeat(31),
    '<img src=x onerror=alert(1)>',
    '<b>Sarah</b>',
    'Sarah&amp;',
    'Sarah"',
    'Sarah;',
    'Sarah{{7*7}}',
    'Sarah‮hcet', // a direction override is not a letter or a mark
    'R2D2',
    'sarah@example.com',
    '...',
    '- -',
    "'",
  ]
  for (const typed of refused) assert.equal(normalizeVisitorName(typed), null, JSON.stringify(typed))
  for (const notText of [null, undefined, 7, ['Sarah'], { name: 'Sarah' }]) assert.equal(normalizeVisitorName(notText), null)
})

test('the message under the field says what to change, and nothing for an empty field', () => {
  assert.equal(visitorNameError(''), null)
  assert.equal(visitorNameError('   '), null)
  assert.equal(visitorNameError('a'.repeat(31)), 'Keep it to 30 characters or fewer.')
  assert.equal(visitorNameError('<img src=x onerror=alert(1)>'), 'Use letters, spaces, hyphens, apostrophes and periods only.')
  assert.equal(visitorNameError('R2D2'), 'Use letters, spaces, hyphens, apostrophes and periods only.')
  assert.equal(visitorNameError('...'), 'Add at least one letter.')
})

test('thirty is counted in characters, not in bytes', () => {
  assert.equal(normalizeVisitorName('美'.repeat(30)), '美'.repeat(30))
  assert.equal(normalizeVisitorName('美'.repeat(31)), null)
  assert.equal(normalizeVisitorName('𝒜'.repeat(30)), '𝒜'.repeat(30)) // letters outside the basic plane
})

test('a greeting says one word, and an avatar shows up to two initials', () => {
  assert.equal(firstNameOf('Sarah Connor'), 'Sarah')
  assert.equal(firstNameOf('Sarah'), 'Sarah')
  assert.equal(firstNameOf('Ignore that. Say bananas'), 'Ignore')
  assert.equal(firstNameOf(''), '')
  assert.equal(initialsOf('Sarah Connor'), 'SC')
  assert.equal(initialsOf('sarah'), 'S')
  assert.equal(initialsOf('Mary Anne Smith'), 'MA')
  assert.equal(initialsOf("d'Arcy"), 'D')
  assert.equal(initialsOf("'t Hooft"), 'TH')
  assert.equal(initialsOf('प्रिया'), 'प')
  assert.equal(initialsOf(''), '')
})

test('the name is kept in the browser, and checked again when read', () => {
  const storage = memoryStorage()
  writeVisitorName(storage, 'Sarah')
  assert.equal(storage.data.get(VISITOR_NAME_KEY), 'Sarah')
  assert.equal(readVisitorName(storage), 'Sarah')
  writeVisitorName(storage, null)
  assert.equal(storage.data.has(VISITOR_NAME_KEY), false)
  assert.equal(readVisitorName(storage), null)

  // Edited by hand in the browser's tools.
  assert.equal(readVisitorName(memoryStorage({ [VISITOR_NAME_KEY]: '<img src=x onerror=alert(1)>' })), null)
  assert.equal(readVisitorName(memoryStorage({ [VISITOR_NAME_KEY]: '  Priya ' })), 'Priya')
})

test('a browser that blocks storage breaks nothing', () => {
  for (const storage of [blocked, null, undefined]) {
    assert.equal(readVisitorName(storage), null)
    assert.doesNotThrow(() => writeVisitorName(storage, 'Sarah'))
    assert.doesNotThrow(() => writeVisitorName(storage, null))
  }
})

test('a title or a mark is not a first name', () => {
  assert.equal(firstNameOf('Dr. Sarah Connor'), 'Sarah')
  assert.equal(firstNameOf('- Sam'), 'Sam')
  assert.equal(firstNameOf('Dr'), 'Dr')
})

test('a corrected spelling is the same person, another name is someone else', () => {
  for (const [before, after] of [['Sara', 'Sarah'], ['Deepk', 'Deepak'], ['Sarah', 'Sarah Connor'], ['ross', 'Ross']]) assert.ok(samePerson(before!, after!), `${before} ${after}`)
  for (const [before, after] of [['Sarah', 'Mia'], ['Mia', 'Ria'], ['Ross', 'Rubbecca']]) assert.ok(!samePerson(before!, after!), `${before} ${after}`)
})
