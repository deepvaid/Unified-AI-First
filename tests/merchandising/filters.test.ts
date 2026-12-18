import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createFilterError, displaysFor, filterGroups, filterLabelFromName, filterNameFromPrefix, filterValues, moveFilter, settingOf,
  type FilterProduct, type FilterSetting,
} from '../../src/merchandising/filters.ts'

const product = (patch: Partial<FilterProduct>): FilterProduct => ({ brand: '', color: '', size: '', category: '', tags: [], price: 0, ...patch })
const products: FilterProduct[] = [
  product({ brand: 'Velle', color: 'Cream', size: 'M', category: 'Tops', tags: ['fabric_Silk', 'new'], price: 75 }),
  product({ brand: 'Velle', color: 'White', size: 'S', category: 'Tops', tags: ['fabric_Linen'], price: 110 }),
  product({ brand: 'Maison Rue', colors: ['Green', 'Black'], color: '', sizes: ['S', 'M', 'L'], size: '', category: 'Dresses', tags: [], price: 128 }),
]

test('the groups and their counts come from the products', () => {
  const groups = filterGroups(products, [])
  assert.deepEqual(groups.map((g) => [g.id, g.products, g.values]), [
    ['category', 3, 2], ['brand', 3, 2], ['color', 3, 4], ['size', 3, 3], ['price', 3, null],
  ])
  assert.equal(groups.find((g) => g.id === 'color')!.display, 'swatch')
})

test('a built-in filter the products have no values for is not listed', () => {
  const groups = filterGroups([product({ brand: 'A', category: 'B', price: 1 })], [])
  assert.deepEqual(groups.map((g) => g.id), ['category', 'brand', 'price'])
})

test('what the merchant set is kept: name, order, on/off, and filters made from a tag prefix', () => {
  // A move writes every filter's position, as the store does.
  const start = filterGroups(products, [])
  const order = moveFilter(moveFilter(moveFilter(start.map((g) => g.id), 'size', -1), 'size', -1), 'size', -1)
  const placed = start.map((g) => ({ ...settingOf(g, 's1'), position: order.indexOf(g.id) }))
  const saved: FilterSetting[] = [
    ...placed.map((s) => (s.id === 'size' ? { ...s, label: 'Sizes', enabled: false } : s)),
    { id: 'tag-fabric', channelId: 's1', source: 'tag-prefix', internalName: 'fabric', label: 'Fabric', enabled: true, position: 9, display: 'checkbox', searchable: false, tagPrefix: 'fabric_' },
  ]
  const groups = filterGroups(products, saved)
  assert.equal(groups[0]!.id, 'size')
  assert.equal(groups[0]!.label, 'Sizes')
  assert.equal(groups[0]!.enabled, false)
  const fabric = groups.at(-1)!
  assert.deepEqual([fabric.id, fabric.products, fabric.values, fabric.custom], ['tag-fabric', 2, 2, true])
  assert.deepEqual([...filterValues(products, 'tag-prefix', 'FABRIC_').keys()], ['Silk', 'Linen'])
})

test('moving a filter up or down, and not past either end', () => {
  assert.deepEqual(moveFilter(['a', 'b', 'c'], 'c', -1), ['a', 'c', 'b'])
  assert.deepEqual(moveFilter(['a', 'b', 'c'], 'a', 1), ['b', 'a', 'c'])
  assert.deepEqual(moveFilter(['a', 'b', 'c'], 'a', -1), ['a', 'b', 'c'])
})

test('names from a tag prefix, and what stops a new filter', () => {
  assert.equal(filterNameFromPrefix('Fabric Type_'), 'fabric_type')
  assert.equal(filterLabelFromName('fabric_type'), 'Fabric type')
  assert.equal(createFilterError({ tagPrefix: '', internalName: 'x' }, []), 'Enter the tag prefix')
  assert.equal(createFilterError({ tagPrefix: 'f_', internalName: '' }, []), 'Enter the name it converts to')
  assert.equal(createFilterError({ tagPrefix: 'f_', internalName: 'Fabric' }, []), 'Use lowercase letters, numbers and underscores')
  assert.equal(createFilterError({ tagPrefix: 'f_', internalName: 'color' }, ['color']), 'A filter already has this name')
  assert.equal(createFilterError({ tagPrefix: 'f_', internalName: 'fabric' }, ['color']), null)
  assert.deepEqual(displaysFor('price'), ['range'])
})
