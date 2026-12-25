// The rows a sample store starts with, and what the browser keeps of them. A sample's campaigns are dated
// from today, so a row nobody changed is kept as a mark only and read again from today's sample.
// Pure — tests/merchandising/sampleRows.test.ts.

export type Row = { id?: unknown; channelId?: unknown }
export type Rows = Record<string, unknown[]>

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)
const idOf = (row: unknown): unknown => (row as Row | null)?.id

export const isAsStarted = (list: unknown[], start: unknown[] = []): boolean => same(list, start)

/** The list as the browser keeps it: an untouched sample row as `{ id, channelId, sample: true }`. */
export function withoutUntouched(list: unknown[], start: unknown[] = []): unknown[] {
  return list.map((row) => (start.some((sample) => same(sample, row)) ? { id: idOf(row), channelId: (row as Row).channelId, sample: true } : row))
}

/** A kept list with its untouched rows as the sample has them today; one the sample no longer has is left out. */
export function withUntouched(list: unknown[], start: unknown[] = []): unknown[] {
  return list.flatMap((row) => ((row as { sample?: unknown } | null)?.sample === true ? start.filter((sample) => idOf(sample) === idOf(row)) : [row]))
}

/** One store's rows for another: ids of their own ("c5@its-id"), also where one row names another. */
export function copiedFor(channelId: string, rows: Rows): Rows {
  const ids = new Set(Object.values(rows).flat().map(idOf))
  const own = (id: unknown): unknown => (ids.has(id) ? `${String(id)}@${channelId}` : id)
  return Object.fromEntries(Object.entries(rows).map(([name, list]) => [name, JSON.parse(JSON.stringify(list), (key, value: unknown) => {
    if (key === 'channelId') return channelId
    if (key === 'id' || key === 'collectionId') return own(value)
    if (key === 'collectionIds') return (value as unknown[]).map(own)
    return value
  }) as unknown[]]))
}
