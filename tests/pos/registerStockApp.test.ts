// A register sale past the stock, and who a register's sales are by, as the app's stores run them.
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
const { useRetailStore } = await import('@/stores/useRetail')

function openTab() {
  memory.clear()
  setActivePinia(createPinia())
  return useCommerceStore()
}
type Commerce = ReturnType<typeof useCommerceStore>
const sellTotes = (commerce: Commerce, qty = 1) => commerce.addPosOrder({
  locationId: 'loc-bondi', registerId: 'reg-bondi-1', staffId: 'assoc-1', total: 249 * qty, tender: 'card', itemCount: qty,
  lines: [{ sku: 'BAG-LTH-BLK', name: 'Leather tote — Black', qty, price: 249 }],
})
const totes = (commerce: Commerce) => commerce.inventoryById.get('pos-BAG-LTH-BLK')!.stockByLocation['loc-bondi']

test('units sold past the stock leave a line in the movements, and only those', () => {
  const commerce = openTab()
  const sale = sellTotes(commerce, 3)
  assert.equal(totes(commerce), 0)
  assert.deepEqual(commerce.stockHistory.map((m) => [m.reason, m.before, m.after, m.location, m.reference]), [
    ['Sold 1 more than in stock. Recount it.', 0, 0, 'loc-bondi', sale.orderNumber],
    ['Register sale', 2, 0, 'loc-bondi', sale.orderNumber],
  ])
  commerce.voidPosOrder(sale.id)
  assert.equal(totes(commerce), 2, 'only what was taken goes back')
  sellTotes(commerce)
  assert.equal(commerce.stockHistory.filter((m) => m.reason.startsWith('Sold')).length, 1)
})

test('whoever is on the register works at its store', () => {
  openTab()
  const retail = useRetailStore()
  for (const store of retail.storeLocations) {
    const member = retail.staffOnRegister(store.id)
    assert.ok(member.active && member.locationIds.includes(store.id), `${member.name} at ${store.name}`)
  }
  assert.equal(retail.staffOnRegister('loc-bondi').name, 'Sienna Mitchell')
  retail.addStaff({ name: 'New Starter', role: 'staff', locationIds: ['loc-bondi'] })
  assert.equal(retail.staffOnRegister('loc-bondi').name, 'Sienna Mitchell', 'someone without a PIN has not signed in')
})
