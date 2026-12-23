import { test } from 'node:test'
import assert from 'node:assert/strict'
import { synonymsFromRows } from '../../src/merchandising/synonymFile.ts'
import { parseCsv } from '../../src/utils/parseCsv.ts'

test('a synonyms file gives one synonym a row, without its heading and rows that find nothing', () => {
  const rows = parseCsv('Queries,Leads to\nsofa; couch; sofa,\nlid,helmet; hat\nalone,\n,helmet\n')
  assert.deepEqual(synonymsFromRows(rows), [
    { type: 'two_way', queries: ['sofa', 'couch'], leadsTo: [] },
    { type: 'one_way', queries: ['lid'], leadsTo: ['helmet', 'hat'] },
  ])
  assert.deepEqual(synonymsFromRows([]), [])
})
