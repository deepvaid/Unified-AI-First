/** Inventory uses whole counts and regular English plurals. */
export function stockQuantity(n: number, noun: 'SKU' | 'location' | 'unit' | 'count' | 'difference' | 'stock record') {
  return `${n.toLocaleString()} ${noun}${n === 1 ? '' : 's'}`
}

const timestamp = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
export const stockDate = (iso: string) => timestamp.format(new Date(iso))

/** The table, its record count and the list export all use the same search results. */
export function filterStockRows<T>(rows: T[], search: string, fields: (row: T) => (string | number | undefined)[]) {
  const term = search.trim().toLowerCase()
  if (!term) return rows
  return rows.filter(row => fields(row).some(field => String(field ?? '').toLowerCase().includes(term)))
}

export function stocktakeImpact(site: string, { differences, gain, loss }: { differences: number; gain: number; loss: number }) {
  if (!differences) return 'The count matches expected stock. Close this stocktake without changing stock?'
  return `Update ${stockQuantity(differences, 'SKU')} at ${site} (${loss} missing, ${gain} found)? This will close the stocktake and record the changes in Movements.`
}
