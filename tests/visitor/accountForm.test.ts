// What Settings keeps in the browser, per account (src/utils/accountForm.ts).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formKey, keepForm, readForm } from '../../src/utils/accountForm.ts'

function storageOf(start: Record<string, string> = {}) {
  const kept = new Map(Object.entries(start))
  return { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => { kept.set(key, value) } }
}
const DEFAULTS = { name: 'Scooter Village', timezone: 'UTC', digest: true }

test('a saved form comes back, for its own account only', () => {
  const storage = storageOf()
  assert.equal(keepForm(storage, formKey('defaults', '1'), { ...DEFAULTS, name: 'Birch', digest: false }), true)
  assert.deepEqual(readForm(storage, formKey('defaults', '1'), DEFAULTS), { name: 'Birch', timezone: 'UTC', digest: false })
  assert.deepEqual(readForm(storage, formKey('defaults', '2'), DEFAULTS), DEFAULTS)
})

test('what is read back is checked field by field', () => {
  const read = (raw: string) => readForm(storageOf({ k: raw }), 'k', DEFAULTS)
  assert.deepEqual(read('{"name":4,"digest":"no","timezone":"Asia/Tokyo","gone":"x"}'), { ...DEFAULTS, timezone: 'Asia/Tokyo' })
  for (const raw of ['not json', 'null', '7', '[]']) assert.deepEqual(read(raw), DEFAULTS, raw)
})

test('blocked storage reads the defaults and says nothing was kept', () => {
  const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
  assert.deepEqual(readForm(blocked, 'k', DEFAULTS), DEFAULTS)
  assert.equal(keepForm(blocked, 'k', DEFAULTS), false)
  assert.equal(keepForm(undefined, 'k', DEFAULTS), false)
})
