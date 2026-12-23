// A synonyms file: one synonym to a row, its queries in the first column and what they lead to in the
// second, with a semicolon between words. Pure, so node:test runs it (tests/merchandising/synonymFile.test.ts).

export interface FileSynonym {
  type: 'one_way' | 'two_way'
  queries: string[]
  leadsTo: string[]
}

const words = (cell = ''): string[] => [...new Set(cell.split(';').map((word) => word.trim()).filter(Boolean))]

/** The synonyms in the rows. A heading row, and a row that would find nothing, are left out. */
export function synonymsFromRows(rows: string[][]): FileSynonym[] {
  const body = rows[0]?.[0]?.toLowerCase() === 'queries' ? rows.slice(1) : rows
  return body.flatMap((row): FileSynonym[] => {
    const queries = words(row[0])
    const leadsTo = words(row[1])
    if (leadsTo.length) return queries.length ? [{ type: 'one_way', queries, leadsTo }] : []
    return queries.length > 1 ? [{ type: 'two_way', queries, leadsTo: [] }] : []
  })
}
