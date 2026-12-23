import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  OPERATING_BUCKETS,
  SAMPLE_OPERATING,
  accountingName,
  clearOperating,
  costOf,
  draftChanged,
  draftOf,
  emptyInputs,
  operatingTotal,
  profitStorageKey,
  readInputs,
  replacedBySample,
  startingInputs,
  withSample,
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

test('Clear under Monthly operating costs clears those, and keeps the tax rate and the shipping cost', () => {
  assert.deepEqual(clearOperating(given), { operating: null, taxRatePct: 25, shippingCostPerOrder: 11.4, accounting: null })
})

test('the sample figures leave the shipping cost alone, and say what of the merchant’s they replace', () => {
  const own: ProfitInputs = { operating: { ...SAMPLE_OPERATING, rent: 10_500 }, taxRatePct: 30, shippingCostPerOrder: 12.5, accounting: null }
  assert.deepEqual(withSample(own, 'xero'), { operating: SAMPLE_OPERATING, taxRatePct: 25, shippingCostPerOrder: 12.5, accounting: 'xero' })
  assert.equal(withSample(own).accounting, null)
  assert.equal(replacedBySample(own), 'operating costs and tax rate')
  assert.equal(replacedBySample({ ...own, taxRatePct: 25 }), 'operating costs')
  assert.equal(replacedBySample({ ...own, operating: null }), 'tax rate')
  // Nothing of the merchant's: a first visit, a connected package, nothing given.
  for (const none of [startingInputs(), given, emptyInputs()]) assert.equal(replacedBySample(none), '')
  // Typed and not saved yet.
  assert.equal(replacedBySample(startingInputs(), true), 'operating costs')
})

test('the costs form knows an unsaved change from the same amount written another way', () => {
  assert.deepEqual([costOf('$4,000'), costOf('4000.50'), costOf(' '), costOf('4k'), costOf('-1'), costOf('99999999999')], [4000, 4000.5, 0, null, null, null])
  const saved = draftOf(SAMPLE_OPERATING)
  assert.equal(saved.rent, '9000')
  assert.equal(draftChanged(saved, SAMPLE_OPERATING), false)
  assert.equal(draftChanged({ ...saved, rent: '9,000' }, SAMPLE_OPERATING), false)
  assert.equal(draftChanged({ ...saved, rent: '5000' }, SAMPLE_OPERATING), true)
  assert.equal(draftChanged({ ...saved, rent: 'about 5k' }, SAMPLE_OPERATING), true)
  assert.equal(draftChanged(draftOf(null), null), false)
  assert.equal(draftChanged({ ...draftOf(null), rent: '0' }, null), true)
})
