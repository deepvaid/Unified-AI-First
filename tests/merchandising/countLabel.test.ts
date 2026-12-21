import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countLabel } from '../../src/merchandising/countLabel.ts'

test('merchandising summaries use singular labels only for one item', () => {
  for (const noun of ['condition', 'collection', 'product', 'result', 'pinning rule', 'merchandising rule'] as const) {
    assert.equal(countLabel(0, noun), `0 ${noun}s`)
    assert.equal(countLabel(1, noun), `1 ${noun}`)
    assert.equal(countLabel(2, noun), `2 ${noun}s`)
  }
})
