// Content search: what a store's search can find beside its products. Pure — tests/merchandising/contentSearch.test.ts.
//
// From the Merchandising Figma file's "Content Search" page: a content is one connection (the
// store's pages, its blog, an Instagram page, a custom feed) and its field configuration. Each
// field of an item says, for search results and for autocomplete, whether what a shopper types is
// matched against it (searchable) and whether it comes back with the result (returnable).

export type ContentKind = 'pages' | 'blog' | 'instagram' | 'custom'

export interface ContentConnection {
  kind: ContentKind
  label: string
  description: string
  icon: string
  /** What one of its items is called in the `type` field. */
  itemType: string
}

export const CONTENT_CONNECTIONS: ContentConnection[] = [
  { kind: 'pages', label: 'Store pages', description: 'About, shipping, returns and the other pages of the store', icon: 'file-text', itemType: 'page' },
  { kind: 'blog', label: 'Store blog', description: 'The articles of the store blog', icon: 'newspaper', itemType: 'article' },
  { kind: 'instagram', label: 'Instagram page', description: 'The posts of the store Instagram page', icon: 'instagram', itemType: 'post' },
  { kind: 'custom', label: 'Custom content', description: 'Items sent to the content feed, such as guides or videos', icon: 'sliders-horizontal', itemType: 'custom' },
]

export function connectionOf(kind: ContentKind): ContentConnection {
  return CONTENT_CONNECTIONS.find((c) => c.kind === kind)!
}

/** The fields every content item has, in the order the field configuration lists them. */
export const CONTENT_FIELDS = ['updated_at', 'type', 'title', 'created_at', 'thumbnail_url', 'id', 'tags', 'url', 'source', 'image_url'] as const
export type ContentFieldName = (typeof CONTENT_FIELDS)[number]

export type ContentFlag = 'searchable' | 'searchableAutocomplete' | 'returnableSearch' | 'returnableAutocomplete'

export const CONTENT_FLAGS: { key: ContentFlag; label: string }[] = [
  { key: 'searchable', label: 'Searchable' },
  { key: 'searchableAutocomplete', label: 'Searchable autocomplete' },
  { key: 'returnableSearch', label: 'Returnable search' },
  { key: 'returnableAutocomplete', label: 'Returnable autocomplete' },
]

export type ContentField = { name: ContentFieldName } & Record<ContentFlag, boolean>

/** Where content is looked up: the search results page, or the suggestions under the search box. */
export type ContentSurface = 'search' | 'autocomplete'

const SURFACE_FLAGS: Record<ContentSurface, { searchable: ContentFlag; returnable: ContentFlag }> = {
  search: { searchable: 'searchable', returnable: 'returnableSearch' },
  autocomplete: { searchable: 'searchableAutocomplete', returnable: 'returnableAutocomplete' },
}

export interface ContentItem {
  id: string
  type: string
  title: string
  url: string
  tags: string[]
  source: string
  thumbnail_url: string
  image_url: string
  created_at: string
  updated_at: string
}

export interface ContentSource {
  id: string
  channelId: string
  kind: ContentKind
  /** Off: its items stay indexed and search leaves them out. */
  enabled: boolean
  fields: ContentField[]
  items: ContentItem[]
  /** When its items were last read, as shown; empty until a first sync. */
  lastSync: string
}

// The field configuration a new content starts from (the Figma's own): search matches the title,
// type and tags, autocomplete the link fields, and each returns what it needs to draw a result.
const DEFAULT_FLAGS: Record<ContentFieldName, [boolean, boolean, boolean, boolean]> = {
  updated_at: [true, true, true, false],
  type: [true, false, true, false],
  title: [true, false, true, true],
  created_at: [false, false, true, true],
  thumbnail_url: [false, true, true, false],
  id: [true, true, false, false],
  tags: [true, false, false, true],
  url: [false, true, false, true],
  source: [false, true, false, false],
  image_url: [false, false, false, false],
}

export function defaultFields(): ContentField[] {
  return CONTENT_FIELDS.map((name) => {
    const [searchable, searchableAutocomplete, returnableSearch, returnableAutocomplete] = DEFAULT_FLAGS[name]
    return { name, searchable, searchableAutocomplete, returnableSearch, returnableAutocomplete }
  })
}

/** The fields with one flag set on the named ones (the bulk switches over selected rows). */
export function setFlag(fields: ContentField[], names: readonly string[], flag: ContentFlag, value: boolean): ContentField[] {
  return fields.map((field) => (names.includes(field.name) ? { ...field, [flag]: value } : field))
}

/** Whether every named field has the flag: what a bulk switch shows. False when none is named. */
export function allHaveFlag(fields: ContentField[], names: readonly string[], flag: ContentFlag): boolean {
  const named = fields.filter((field) => names.includes(field.name))
  return named.length > 0 && named.every((field) => field[flag])
}

export function searchableFields(fields: ContentField[], surface: ContentSurface): ContentFieldName[] {
  return fields.filter((field) => field[SURFACE_FLAGS[surface].searchable]).map((field) => field.name)
}

export function returnedFields(fields: ContentField[], surface: ContentSurface): ContentFieldName[] {
  return fields.filter((field) => field[SURFACE_FLAGS[surface].returnable]).map((field) => field.name)
}

/** A field of an item as text: its tags as hashtags. */
export function fieldText(item: ContentItem, name: ContentFieldName): string {
  return name === 'tags' ? item.tags.map((tag) => `#${tag}`).join(' ') : item[name]
}

/**
 * The items a query finds on a surface: every word typed must be in one of the surface's
 * searchable fields. Nothing typed finds everything; no searchable field finds nothing.
 */
export function searchContent(source: Pick<ContentSource, 'fields' | 'items'>, query: string, surface: ContentSurface): ContentItem[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return source.items
  const names = searchableFields(source.fields, surface)
  return source.items.filter((item) => {
    const text = names.map((name) => fieldText(item, name).toLowerCase()).join('\n')
    return words.every((word) => text.includes(word))
  })
}

/** Whether an item changed after it was first read. */
export function itemChange(item: ContentItem): 'Created' | 'Updated' {
  return item.updated_at === item.created_at ? 'Created' : 'Updated'
}

/** The connections a store has not added yet: a connection is one content. */
export function unusedConnections(sources: Pick<ContentSource, 'kind'>[]): ContentConnection[] {
  return CONTENT_CONNECTIONS.filter((connection) => !sources.some((source) => source.kind === connection.kind))
}

/* — Items — */

type ItemSeed = [slug: string, title: string, tags: string[], created: string, updated?: string]

const PATHS: Record<ContentKind, string> = { pages: '/pages', blog: '/blogs/news', instagram: '/instagram', custom: '/content' }

function itemsOf(kind: ContentKind, seeds: ItemSeed[]): ContentItem[] {
  const { label, itemType } = connectionOf(kind)
  return seeds.map(([slug, title, tags, created, updated], index) => ({
    id: `${itemType}-${101 + index}`,
    type: itemType,
    title,
    url: `${PATHS[kind]}/${slug}`,
    tags,
    source: label,
    // A page has no picture.
    thumbnail_url: kind === 'pages' ? '' : `${PATHS[kind]}/${slug}-thumb.jpg`,
    image_url: kind === 'pages' ? '' : `${PATHS[kind]}/${slug}.jpg`,
    created_at: `${created}T09:00:00Z`,
    updated_at: `${updated ?? created}T09:00:00Z`,
  }))
}

// What a connection holds on the day it is added: pages and posts any shop has. A custom feed is
// empty until something is sent to it.
const STARTER: Record<ContentKind, ItemSeed[]> = {
  pages: [
    ['about-us', 'About us', ['company'], '2026-03-02'],
    ['shipping', 'Shipping and delivery', ['shipping', 'delivery'], '2026-03-02', '2026-11-18'],
    ['returns', 'Returns and refunds', ['returns', 'refunds'], '2026-03-02', '2026-10-06'],
    ['faq', 'Frequently asked questions', ['help'], '2026-03-09', '2026-12-01'],
    ['contact', 'Contact us', ['help', 'contact'], '2026-03-02'],
    ['privacy', 'Privacy policy', ['legal'], '2026-03-02'],
  ],
  blog: [
    ['our-story', 'Our story', ['company'], '2026-04-14'],
    ['how-we-pack', 'How we pack and ship your order', ['shipping', 'behindthescenes'], '2026-06-03'],
    ['gift-guide', 'The gift guide', ['gifts', 'guide'], '2026-11-10', '2026-12-08'],
    ['meet-the-team', 'Meet the team', ['company', 'behindthescenes'], '2026-09-22'],
  ],
  instagram: [
    ['new-in', 'New in this week', ['newin'], '2026-12-09'],
    ['packing-day', 'Packing day at the warehouse', ['behindthescenes'], '2026-12-04'],
    ['customer-photo', 'A customer photo we love', ['community'], '2026-11-27'],
    ['gift-ideas', 'Gift ideas for the season', ['gifts'], '2026-11-20', '2026-11-21'],
  ],
  custom: [],
}

export function starterItems(kind: ContentKind): ContentItem[] {
  return itemsOf(kind, STARTER[kind])
}

/** A content as it is on the day it is added. `syncedAt` is when its items were read, as shown. */
export function newContentSource(id: string, channelId: string, kind: ContentKind, fields: ContentField[], syncedAt: string): ContentSource {
  const items = starterItems(kind)
  return { id, channelId, kind, enabled: true, fields: fields.map((field) => ({ ...field })), items, lastSync: items.length > 0 ? syncedAt : '' }
}

/** The sample store's contents (a scooter shop): its pages, its blog and its Instagram page. */
export function sampleContentSources(channelId: string): ContentSource[] {
  const source = (kind: ContentKind, enabled: boolean, lastSync: string, items: ContentItem[]): ContentSource =>
    ({ id: `content-${kind}`, channelId, kind, enabled, fields: defaultFields(), items, lastSync })
  return [
    source('pages', true, 'Dec 17, 2026 at 6:00 AM', starterItems('pages')),
    source('blog', true, 'Dec 17, 2026 at 6:00 AM', itemsOf('blog', [
      ['choosing-a-helmet', 'How to choose a scooter helmet', ['helmet', 'safety', 'guide'], '2026-05-12', '2026-11-30'],
      ['commuter-scooters', 'The best e-scooters for commuting', ['escooter', 'commuting', 'guide'], '2026-08-19'],
      ['battery-care', 'Looking after your battery in winter', ['battery', 'maintenance'], '2026-11-04'],
      ['lock-it-right', 'Locking your scooter the right way', ['lock', 'security'], '2026-07-01', '2026-09-15'],
      ['lights-and-the-law', 'Lights, reflectors and the law', ['lights', 'safety'], '2026-10-21'],
    ])),
    source('instagram', false, 'Dec 12, 2026 at 1:41 PM', itemsOf('instagram', [
      ['city-ride', 'Sunday ride through the city', ['escooter', 'cityride'], '2026-12-06'],
      ['new-helmets', 'The new helmet colours are in', ['helmet', 'newin'], '2026-12-02'],
      ['workshop', 'In the workshop: a brake service', ['maintenance', 'behindthescenes'], '2026-11-25'],
      ['night-lights', 'Seen at night', ['lights', 'safety'], '2026-11-14', '2026-11-15'],
    ])),
  ]
}
