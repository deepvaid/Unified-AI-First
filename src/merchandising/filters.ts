// The filters a store's search results and smart collections offer: which, in what order, under
// what name and how each is drawn. Pure — tests/merchandising/filters.test.ts.
//
// As Findify's Settings › Primary setup › Filtering: the groups come from the products themselves
// (how many products have a value, how many values), and what the merchant sets is kept beside them.
// A store can add a filter read from a tag prefix ("fabric_" → Fabric). The storefront does not
// read these yet.

export type FilterSource = 'category' | 'brand' | 'color' | 'size' | 'price' | 'tag-prefix'
export type FilterDisplay = 'checkbox' | 'range' | 'swatch'

/** What the merchant set for one filter. A filter never touched has no setting. */
export interface FilterSetting {
  id: string
  channelId: string
  source: FilterSource
  /** The name the filter has in results ("color", "fabric"). */
  internalName: string
  label: string
  enabled: boolean
  position: number
  display: FilterDisplay
  /** Shoppers can search inside the filter's values. */
  searchable: boolean
  /** Tags starting with this become the filter's values. */
  tagPrefix?: string
}

/** A filter as the page lists it: the setting, or the default, with the counts read from the products. */
export interface FilterGroup extends Omit<FilterSetting, 'channelId'> {
  products: number
  /** Distinct values; null for a price range. */
  values: number | null
  /** Added by the merchant (from a tag prefix), so it can be deleted. */
  custom: boolean
}

export interface FilterProduct {
  brand: string
  color: string
  colors?: string[]
  size: string
  sizes?: string[]
  category: string
  tags: string[]
  price: number
}

export const BUILT_IN_FILTERS: { source: Exclude<FilterSource, 'tag-prefix'>; label: string; display: FilterDisplay; searchable: boolean }[] = [
  { source: 'category', label: 'Category', display: 'checkbox', searchable: true },
  { source: 'brand', label: 'Brand', display: 'checkbox', searchable: true },
  { source: 'color', label: 'Color', display: 'swatch', searchable: false },
  { source: 'size', label: 'Size', display: 'checkbox', searchable: false },
  { source: 'price', label: 'Price', display: 'range', searchable: false },
]

export const FILTER_DISPLAY_LABELS: Record<FilterDisplay, string> = { checkbox: 'Checkboxes', range: 'Range slider', swatch: 'Colour swatches' }

/** The ways a filter from this source can be drawn. */
export function displaysFor(source: FilterSource): FilterDisplay[] {
  if (source === 'price') return ['range']
  if (source === 'color') return ['swatch', 'checkbox']
  return ['checkbox']
}

function valuesOf(p: FilterProduct, source: FilterSource, tagPrefix = ''): string[] {
  switch (source) {
    case 'category': return [p.category]
    case 'brand': return [p.brand]
    case 'color': return p.colors?.length ? p.colors : [p.color]
    case 'size': return p.sizes?.length ? p.sizes : [p.size]
    case 'price': return []
    case 'tag-prefix': {
      const prefix = tagPrefix.toLowerCase()
      return prefix ? p.tags.filter((t) => t.toLowerCase().startsWith(prefix)).map((t) => t.slice(prefix.length).replace(/^[\s:_-]+/, '')) : []
    }
  }
}

/** Each value of the filter and how many products have it. */
export function filterValues(products: FilterProduct[], source: FilterSource, tagPrefix?: string): Map<string, number> {
  const counts = new Map<string, number>()
  for (const p of products) {
    for (const value of new Set(valuesOf(p, source, tagPrefix).map((v) => v.trim()).filter(Boolean))) {
      counts.set(value, (counts.get(value) ?? 0) + 1)
    }
  }
  return counts
}

function counts(products: FilterProduct[], source: FilterSource, tagPrefix?: string): { products: number; values: number | null } {
  if (source === 'price') return { products: products.filter((p) => p.price > 0).length, values: null }
  const values = filterValues(products, source, tagPrefix)
  const having = products.filter((p) => valuesOf(p, source, tagPrefix).some((v) => v.trim() !== '')).length
  return { products: having, values: values.size }
}

/** The store's filters in order: the built-in ones its products have values for, then those it added. */
export function filterGroups(products: FilterProduct[], saved: FilterSetting[]): FilterGroup[] {
  const groups: FilterGroup[] = []
  BUILT_IN_FILTERS.forEach((built, index) => {
    const setting = saved.find((s) => s.id === built.source)
    const counted = counts(products, built.source)
    if (counted.products === 0 && !setting) return
    groups.push({
      id: built.source, source: built.source, internalName: built.source, label: built.label,
      enabled: true, position: index, display: built.display, searchable: built.searchable,
      ...(setting ? withoutChannel(setting) : {}),
      ...counted, custom: false,
    })
  })
  for (const setting of saved.filter((s) => s.source === 'tag-prefix')) {
    groups.push({ ...withoutChannel(setting), ...counts(products, 'tag-prefix', setting.tagPrefix), custom: true })
  }
  return groups.sort((a, b) => a.position - b.position)
}

function withoutChannel(setting: FilterSetting): Omit<FilterSetting, 'channelId'> {
  const { channelId: _channelId, ...rest } = setting
  return rest
}

/** The group as a setting to keep. */
export function settingOf(group: FilterGroup, channelId: string): FilterSetting {
  const { products: _p, values: _v, custom: _c, ...setting } = group
  return { ...setting, channelId }
}

/** The order after moving one filter up (-1) or down (1). */
export function moveFilter(ids: string[], id: string, by: -1 | 1): string[] {
  const from = ids.indexOf(id)
  const to = from + by
  if (from < 0 || to < 0 || to >= ids.length) return ids
  const next = [...ids]
  next.splice(from, 1)
  next.splice(to, 0, id)
  return next
}

/** A tag prefix as the name it converts to: "Fabric_" → "fabric". */
export function filterNameFromPrefix(prefix: string): string {
  return prefix.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
}

/** "fabric_type" → "Fabric type". */
export function filterLabelFromName(name: string): string {
  const words = name.replace(/_+/g, ' ').trim()
  return words ? words[0]!.toUpperCase() + words.slice(1) : ''
}

/** Why a filter from this tag prefix cannot be made, or null. */
export function createFilterError(input: { tagPrefix: string; internalName: string }, takenNames: string[]): string | null {
  if (input.tagPrefix.trim() === '') return 'Enter the tag prefix'
  if (input.internalName.trim() === '') return 'Enter the name it converts to'
  if (!/^[a-z0-9_]+$/.test(input.internalName)) return 'Use lowercase letters, numbers and underscores'
  if (takenNames.includes(input.internalName)) return 'A filter already has this name'
  return null
}
