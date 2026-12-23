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
  const paths = headers.map((h) => h.value ?? h.key).filter((p) => typeof p === 'string').map((p) => p.split('.'))
  return rows.filter((row) => paths.some((path) => {
    const value = path.reduce<unknown>((at, name) => (at as Record<string, unknown> | null | undefined)?.[name], row)
    return value != null && String(value).toLocaleLowerCase().includes(text)
  })).length
}
