import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { readStored, writeStored } from '../../src/utils/browserStorage.ts'

const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
const use = (descriptor: PropertyDescriptor) =>
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, ...descriptor })

afterEach(() => {
  if (original) Object.defineProperty(globalThis, 'localStorage', original)
  else delete (globalThis as { localStorage?: Storage }).localStorage
})

test('keeps, reads back and removes a value', () => {
  const kept = new Map<string, string>()
  use({ value: {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  } })
  assert.equal(readStored('a'), null)
  assert.equal(writeStored('a', '1'), true)
  assert.equal(readStored('a'), '1')
  assert.equal(writeStored('a', null), true)
  assert.equal(readStored('a'), null)
})

test('a browser that blocks storage throws on touching it: nothing kept, no error', () => {
  use({ get() { throw new Error('SecurityError') } })
  assert.equal(readStored('a'), null)
  assert.equal(writeStored('a', '1'), false)
})

test('a full browser refuses the write but still reads', () => {
  use({ value: { getItem: () => 'old', setItem() { throw new Error('QuotaExceededError') }, removeItem() {} } })
  assert.equal(writeStored('a', '1'), false)
  assert.equal(readStored('a'), 'old')
})
