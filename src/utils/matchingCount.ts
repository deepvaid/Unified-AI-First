type Headers = readonly { key?: unknown; value?: unknown }[]

/**
 * The rows a `v-data-table` keeps for its `search`. The table filters inside itself, so
 * what a toolbar counts and an export holds has to be worked out beside it, by the table's
 * own rule: a row stays when the value under any of its columns contains the text, in any case.
 * A table that drops columns where it is narrow gives every one of its headers here, not the visible ones,
 * and takes the rows with `no-filter`: its own search would miss what a dropped column holds.
 */
export function matchingRows<T extends object>(rows: T[], headers: Headers, search: string | null | undefined): T[] {
  if (!search) return rows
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
  }))
}

/** How many rows that is, for a list that only counts them. */
export function matchingCount(rows: object[], headers: Headers, search: string | null | undefined): number {
  return matchingRows(rows, headers, search).length
}

/** What Select all leaves ticked: the rows on screen, added to the ones an earlier search ticked. */
export function selectedWith<Id extends number | string>(selected: Id[], rows: { id: Id }[]): Id[] {
  return [...new Set([...selected, ...rows.map((row) => row.id)])]
}
