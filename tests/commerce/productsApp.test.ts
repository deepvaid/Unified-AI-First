// Products as the app's store keeps them: the number of variants a list shows is the number there are,
// and no two variants go by one SKU, so stock can be counted and movements told apart.
// The stores import each other with '@/', so the resolve hook is registered first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const window = new EventTarget()
setMaxListeners(0, window)
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, String(value)) },
    removeItem: (key: string) => { memory.delete(key) },
    key: (index: number) => [...memory.keys()][index] ?? null,
    get length() { return memory.size },
    clear: () => memory.clear(),
  },
  window,
})

const { createPinia, setActivePinia } = await import('pinia')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useProductExtrasStore } = await import('@/stores/useProductExtras')
const { productsMatching } = await import('@/commerce/collectionRules')

function openTab() {
  memory.clear()
  setActivePinia(createPinia())
  return useCommerceStore()
}

test('the variant count of every product is the number of variants it has', () => {
  const wrong = openTab().products.filter((p) => p.type === 'product' && p.variants !== (p.detail?.variantsList.length || 1))
  assert.deepEqual(wrong.map((p) => `${p.name}: ${p.variants}`), [])
})

test('variants saved without a SKU, and those of a copy, each have their own in Inventory', () => {
  const commerce = openTab()
  const source = commerce.products.find((p) => (p.detail?.variantsList.length ?? 0) > 1)!
  const [first, second] = source.detail!.variantsList
  const input = {
    name: 'Trail Jacket', sku: '', category: 'Outerwear', vendor: '', price: '90.00', inventory: 0, variants: 2, type: 'product' as const, publishStatus: 'Published' as const,
    detail: { ...source.detail!, variantsList: [{ ...first!, id: 1, title: 'Small', sku: '' }, { ...second!, id: 2, title: 'Large', sku: '' }] },
  }
  const made = commerce.createProduct(input)
  commerce.updateProductDraft(made.id, input)
  const copy = commerce.duplicateProduct(made.id)!
  const skus = (id: number) => commerce.inventory.filter((row) => row.id.startsWith(`product-${id}-`)).map((row) => row.sku)
  assert.deepEqual(skus(made.id), [`${made.sku}-SMALL`, `${made.sku}-LARGE`])
  assert.deepEqual(skus(copy.id), [`${made.sku}-SMALL-COPY`, `${made.sku}-LARGE-COPY`])
})

test('every sample automated collection holds the products its conditions let in, and none is empty', () => {
  const own = openTab().products.filter((p) => !p.channelIds?.length)
  const automated = useProductExtrasStore().collections.filter((c) => c.type === 'Automated')
  assert.equal(automated.length, 20)
  assert.deepEqual(
    automated.map((c) => `${c.title}: ${productsMatching(own, c.rules, c.matchMode).length}`),
    automated.map((c) => `${c.title}: ${c.productCount}`),
  )
  assert.ok(automated.every((c) => c.productCount > 0))
})
