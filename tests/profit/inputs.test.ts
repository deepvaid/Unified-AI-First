import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  OPERATING_BUCKETS,
  SAMPLE_OPERATING,
  accountingName,
  emptyInputs,
  operatingTotal,
  profitStorageKey,
  readInputs,
  startingInputs,
  writeInputs,
} from '../../src/profit/inputs.ts'
import type { InputStorage, ProfitInputs } from '../../src/profit/inputs.ts'

function memoryStorage(seed: Record<string, string> = {}): InputStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(seed))
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) }
}

const given: ProfitInputs = { operating: SAMPLE_OPERATING, taxRatePct: 25, shippingCostPerOrder: 11.4, accounting: 'quickbooks' }

test('the six buckets come to the monthly total', () => {
  assert.equal(OPERATING_BUCKETS.length, 6)
  assert.equal(operatingTotal(SAMPLE_OPERATING), 67_000)
  assert.equal(accountingName('myob'), 'MYOB')
})

test('inputs are kept per account, and come back as they were given', () => {
  const storage = memoryStorage()
  writeInputs(storage, '2000290', given)
  assert.deepEqual(readInputs(storage, '2000290'), given)
  assert.deepEqual(readInputs(storage, '2000291'), startingInputs())
  assert.deepEqual([...storage.data.keys()], [profitStorageKey('2000290')])
  assert.equal(profitStorageKey('2000290'), 'mp.profit.v1:2000290')
})

test('a first visit starts from the sample costs and tax rate, and a clear is kept', () => {
  const storage = memoryStorage()
  assert.deepEqual(readInputs(storage, '2000290'), { operating: SAMPLE_OPERATING, taxRatePct: 25, shippingCostPerOrder: null, accounting: null })
  assert.deepEqual(readInputs(storage, '2000290'), startingInputs())
  assert.equal(storage.data.size, 0) // reading keeps nothing
  writeInputs(storage, '2000290', emptyInputs())
  assert.equal(storage.data.size, 1)
  assert.deepEqual(readInputs(storage, '2000290'), emptyInputs())
})

test('what cannot be an input is dropped, the rest is kept', () => {
  const read = (saved: unknown) => readInputs(memoryStorage({ [profitStorageKey('a')]: JSON.stringify(saved) }), 'a')
  assert.deepEqual(read({ ...given, taxRatePct: 140 }), { ...given, taxRatePct: null })
  assert.deepEqual(read({ ...given, shippingCostPerOrder: -3 }), { ...given, shippingCostPerOrder: null })
  assert.deepEqual(read({ ...given, accounting: 'sage' }), { ...given, accounting: null })
  assert.deepEqual(read({ ...given, operating: { ...SAMPLE_OPERATING, rent: 'lots' } }), { ...given, operating: null })
  assert.deepEqual(read({ ...given, operating: { rent: 1 } }), { ...given, operating: null }) // a bucket missing
  assert.deepEqual(read({ ...given, operating: { ...SAMPLE_OPERATING, wages: 1e12 } }), { ...given, operating: null })
  // Nothing readable is a first visit.
  assert.deepEqual(read(null), startingInputs())
  assert.deepEqual(read('profit'), startingInputs())
  assert.deepEqual(readInputs(memoryStorage({ [profitStorageKey('a')]: '{not json' }), 'a'), startingInputs())
})

test('a browser that blocks storage breaks nothing', () => {
  const blocked: InputStorage = {
    getItem: () => { throw new Error('blocked') },
    setItem: () => { throw new Error('blocked') },
  }
  for (const storage of [blocked, null, undefined]) {
    assert.deepEqual(readInputs(storage, 'a'), startingInputs())
    assert.doesNotThrow(() => writeInputs(storage, 'a', given))
    assert.doesNotThrow(() => writeInputs(storage, 'a', emptyInputs()))
  }
})
