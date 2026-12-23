/**
 * How many rows a `v-data-table` keeps for its `search`. The table filters inside
 * itself, so a toolbar's count has to be worked out beside it, by the table's own rule:
 * a row stays when the value under any of its columns contains the text, in any case.
 */
export function matchingCount(
  rows: readonly object[],
  headers: readonly { key?: unknown; value?: unknown }[],
  search: string | null | undefined,
): number {
  if (!search) return rows.length
  const text = search.toLocaleLowerCase()
  // A column names where its value is, or works it out from the row.
  const columns = headers.map((h) => h.value ?? h.key).flatMap((at): ((row: object) => unknown)[] => {
    if (typeof at === 'function') return [(row) => at(row)]
    if (typeof at !== 'string') return []
    const path = at.split('.')
    return [(row) => path.reduce<unknown>((part, name) => (part as Record<string, unknown> | null | undefined)?.[name], row)]
  })
  return rows.filter((row) => columns.some((valueIn) => {
    const value = valueIn(row)
    return value != null && String(value).toLocaleLowerCase().includes(text)
  })).length
}
