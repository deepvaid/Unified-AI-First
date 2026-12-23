import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SKIP_COLUMN, guessMapping, mappingProblem, planImport } from '../../src/commerce/productImport.ts'
import { parseCsv } from '../../src/utils/parseCsv.ts'

test('a CSV is read with quoted delimiters, line breaks and quotes, a byte order mark and Windows line ends', () => {
  assert.deepEqual(parseCsv('\uFEFFname,price\r\n"Helmet, ""Sage""",64.99\r\n\r\n"Two\nlines",1\r\n'), [['name', 'price'], ['Helmet, "Sage"', '64.99'], ['Two\nlines', '1']])
  assert.deepEqual(parseCsv('a;b\n1;"x;y"', ';'), [['a', 'b'], ['1', 'x;y']])
  assert.deepEqual(parseCsv('a\tb', '\t'), [['a', 'b']])
  assert.deepEqual(parseCsv(''), [])
})

test('columns are matched to fields by their heading, each field once', () => {
  assert.deepEqual(guessMapping(['product_name', 'SKU Code', 'Unit Price', 'stock_qty', 'supplier', 'Title', 'colour']), ['Name', 'SKU', 'Price', 'Inventory', 'Brand', SKIP_COLUMN, SKIP_COLUMN])
})

test('a file needs a name and a price column, and a field is chosen once', () => {
  assert.match(mappingProblem(['SKU', 'Price'])!, /name/)
  assert.match(mappingProblem(['Name', SKIP_COLUMN])!, /price/)
  assert.match(mappingProblem(['Name', 'Price', 'Price'])!, /two columns/)
  assert.equal(mappingProblem(['Name', 'Price', SKIP_COLUMN]), null)
})

test('what a file would add, and why the other rows are left out', () => {
  const { products, skipped } = planImport([
    ['Helmet', 'H-1', '$1,299.5', '40', ''],
    ['', 'H-2', '5', '1', ''],
    ['Lock', 'H-3', 'free', '1', ''],
    ['Pump', 'old-1', '5', '1', ''],
    ['Bell', 'h-1', '5', '1', ''],
    ['Light', '', '5', '', 'Lumo'],
    ['Mirror', '', '6', 'many', ''],
  ], ['Name', 'SKU', 'Price', 'Inventory', 'Brand'], ['OLD-1', ''])
  assert.deepEqual(products, [
    { name: 'Helmet', sku: 'H-1', price: '1299.50', inventory: 40, vendor: '', category: 'Uncategorized' },
    { name: 'Light', sku: '', price: '5.00', inventory: 0, vendor: 'Lumo', category: 'Uncategorized' },
  ])
  assert.deepEqual(skipped.map((one) => [one.row, one.problem]), [
    [3, 'No name'], [4, 'No price'], [5, 'SKU is already in your catalog'], [6, 'SKU is in the file twice'], [8, 'Stock is not a number'],
  ])
})
