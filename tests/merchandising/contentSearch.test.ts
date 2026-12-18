import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  CONTENT_CONNECTIONS, CONTENT_FIELDS, CONTENT_FLAGS, allHaveFlag, defaultFields, fieldText, itemChange, newContentSource,
  returnedFields, sampleContentSources, searchContent, searchableFields, setFlag, starterItems, unusedConnections,
} from '../../src/merchandising/contentSearch.ts'

const blog = () => sampleContentSources('shop').find((s) => s.kind === 'blog')!
const titles = (items: { title: string }[]) => items.map((i) => i.title)

describe('the field configuration', () => {
  it('starts with every field once, as the design has it', () => {
    const fields = defaultFields()
    assert.deepEqual(fields.map((f) => f.name), [...CONTENT_FIELDS])
    assert.deepEqual(searchableFields(fields, 'search'), ['updated_at', 'type', 'title', 'id', 'tags'])
    assert.deepEqual(searchableFields(fields, 'autocomplete'), ['updated_at', 'thumbnail_url', 'id', 'url', 'source'])
    assert.deepEqual(returnedFields(fields, 'search'), ['updated_at', 'type', 'title', 'created_at', 'thumbnail_url'])
    assert.deepEqual(returnedFields(fields, 'autocomplete'), ['title', 'created_at', 'tags', 'url'])
  })
  it('sets one flag on the named fields and leaves the rest and the original alone', () => {
    const fields = defaultFields()
    const changed = setFlag(fields, ['title', 'url'], 'searchableAutocomplete', true)
    assert.equal(changed.find((f) => f.name === 'title')!.searchableAutocomplete, true)
    assert.equal(changed.find((f) => f.name === 'url')!.searchableAutocomplete, true)
    assert.equal(changed.find((f) => f.name === 'tags')!.searchableAutocomplete, false)
    assert.equal(fields.find((f) => f.name === 'title')!.searchableAutocomplete, false)
    assert.equal(changed.find((f) => f.name === 'title')!.searchable, true)
  })
  it('shows a bulk switch on only when every selected field has the flag', () => {
    const fields = defaultFields()
    assert.equal(allHaveFlag(fields, ['updated_at', 'title'], 'searchable'), true)
    assert.equal(allHaveFlag(fields, ['updated_at', 'title', 'created_at'], 'searchable'), false)
    assert.equal(allHaveFlag(fields, [], 'searchable'), false)
    for (const { key } of CONTENT_FLAGS) assert.equal(allHaveFlag(setFlag(fields, CONTENT_FIELDS, key, true), CONTENT_FIELDS, key), true)
  })
})

describe('what a query finds', () => {
  it('finds everything when nothing is typed', () => {
    assert.equal(searchContent(blog(), '  ', 'search').length, blog().items.length)
  })
  it('matches searchable fields only', () => {
    // Search reads the title and tags; the link is searchable for autocomplete only.
    assert.deepEqual(titles(searchContent(blog(), 'helmet', 'search')), ['How to choose a scooter helmet'])
    assert.deepEqual(titles(searchContent(blog(), 'commuter-scooters', 'search')), [])
    assert.deepEqual(titles(searchContent(blog(), 'commuter-scooters', 'autocomplete')), ['The best e-scooters for commuting'])
    assert.deepEqual(titles(searchContent(blog(), 'helmet colours', 'autocomplete')), [])
  })
  it('needs every word, in any field, whatever the case', () => {
    assert.deepEqual(titles(searchContent(blog(), 'SAFETY lights', 'search')), ['Lights, reflectors and the law'])
    assert.deepEqual(titles(searchContent(blog(), 'safety battery', 'search')), [])
  })
  it('finds nothing once no field is searchable', () => {
    const source = { ...blog(), fields: setFlag(defaultFields(), CONTENT_FIELDS, 'searchable', false) }
    assert.deepEqual(searchContent(source, 'helmet', 'search'), [])
    assert.equal(searchContent(source, '', 'search').length, source.items.length)
  })
  it('follows a change to the configuration', () => {
    const source = { ...blog(), fields: setFlag(defaultFields(), ['url'], 'searchable', true) }
    assert.deepEqual(titles(searchContent(source, 'commuter-scooters', 'search')), ['The best e-scooters for commuting'])
  })
})

describe('items', () => {
  it('reads tags as hashtags and other fields as they are', () => {
    const item = blog().items[0]!
    assert.equal(fieldText(item, 'tags'), '#helmet #safety #guide')
    assert.equal(fieldText(item, 'url'), '/blogs/news/choosing-a-helmet')
    assert.equal(fieldText(item, 'type'), 'article')
  })
  it('says which items changed after they were first read', () => {
    assert.equal(itemChange(blog().items[0]!), 'Updated')
    assert.equal(itemChange(blog().items[1]!), 'Created')
  })
  it('gives every starter item its own id and the type of its connection', () => {
    for (const { kind, itemType } of CONTENT_CONNECTIONS) {
      const items = starterItems(kind)
      assert.equal(new Set(items.map((i) => i.id)).size, items.length)
      assert.ok(items.every((i) => i.type === itemType && i.url.startsWith('/')))
    }
    assert.deepEqual(starterItems('custom'), [])
    assert.ok(starterItems('pages').every((i) => i.image_url === ''))
  })
})

describe('a store’s contents', () => {
  it('seeds the sample store with three contents of its own channel', () => {
    const sources = sampleContentSources('shop')
    assert.deepEqual(sources.map((s) => s.kind), ['pages', 'blog', 'instagram'])
    assert.ok(sources.every((s) => s.channelId === 'shop' && s.items.length > 0 && s.lastSync !== ''))
    assert.equal(new Set(sources.map((s) => s.id)).size, 3)
  })
  it('offers only the connections not added yet', () => {
    assert.deepEqual(unusedConnections(sampleContentSources('shop')).map((c) => c.kind), ['custom'])
    assert.equal(unusedConnections([]).length, CONTENT_CONNECTIONS.length)
  })
  it('adds a content switched on, with its own copy of the fields', () => {
    const fields = defaultFields()
    const source = newContentSource('c1', 'shop', 'blog', fields, 'Dec 17, 2026 at 9:41 AM')
    assert.equal(source.enabled, true)
    assert.equal(source.lastSync, 'Dec 17, 2026 at 9:41 AM')
    assert.equal(source.items.length, starterItems('blog').length)
    fields[0]!.searchable = false
    assert.equal(source.fields[0]!.searchable, true)
  })
  it('has no sync to show for a custom feed nothing was sent to', () => {
    const source = newContentSource('c2', 'shop', 'custom', defaultFields(), 'Dec 17, 2026 at 9:41 AM')
    assert.deepEqual(source.items, [])
    assert.equal(source.lastSync, '')
  })
})
