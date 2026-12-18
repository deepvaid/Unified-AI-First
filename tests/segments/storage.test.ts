import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readSegments, segmentsStorageKey, writeSegments } from '../../src/segments/storage.ts'
import { seedSegments } from '../../src/segments/seeds.ts'

function memory() {
  const data = new Map<string, string>()
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), data }
}

test('nothing kept reads as null, so the store starts from the samples', () => {
  assert.equal(readSegments(memory(), '2000290'), null)
  assert.equal(readSegments(undefined, '2000290'), null)
})

test('segments come back as they were kept, per account', () => {
  const storage = memory()
  const edited = seedSegments()
  edited[6]!.nextGen!.rules[0]!.criteria[0]!.frequencyValue = '3'
  writeSegments(storage, '2000290', edited)
  assert.deepEqual(readSegments(storage, '2000290'), edited)
  assert.equal(readSegments(storage, '2000291'), null)
  assert.ok(storage.data.has(segmentsStorageKey('2000290')))
})

test('an emptied list stays empty', () => {
  const storage = memory()
  writeSegments(storage, 'a', [])
  assert.deepEqual(readSegments(storage, 'a'), [])
})

test('hand-edited or older values are checked again', () => {
  const storage = memory()
  const [good] = seedSegments()
  storage.setItem(segmentsStorageKey('a'), JSON.stringify([
    good,
    { id: 'x', name: 'Broken' },
    { ...good, id: 99, name: 'Bad rules', nextGen: { rules: [{ criteria: [{ category: 'Nope' }] }] } },
    { ...good, id: 98, name: 'Old criterion', nextGen: { rules: [{ connector: 'AND', criteria: [{ category: 'Purchase Activity', field: 'Placed Orders' }] }] } },
  ]))
  const read = readSegments(storage, 'a')!
  assert.deepEqual(read.map((s) => s.name), ['High Value Customers', 'Bad rules', 'Old criterion'])
  assert.equal(read[1]!.nextGen, undefined)
  const old = read[2]!.nextGen!.rules[0]!.criteria[0]!
  assert.equal(old.frequency, 'At Least Once')
  assert.equal(old.monetaryValue, '')
  storage.setItem(segmentsStorageKey('b'), '{not json')
  assert.equal(readSegments(storage, 'b'), null)
})
