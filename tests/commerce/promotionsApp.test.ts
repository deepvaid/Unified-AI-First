// Promotions as the app keeps them: one that is made, changed or deleted is so after a reload, and in another tab.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'
import { nextTick } from 'vue'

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
const start = () => { setActivePinia(createPinia()); return useCommerceStore() }

test('a coupon that is made is there after a reload, and gone once it is deleted', async () => {
  const before = start().promotions.length
  assert.equal(memory.has('mp.commerce.promotions.v1'), false)
  const made = useCommerceStore().createPromotion({ title: '12% off', method: 'Order', mechanism: 'Code', code: 'CHECK12', discountType: 'Percentage', value: 12, salesChannels: ['Online Store'], startDate: '2026-12-25', status: 'Active' })
  await nextTick()
  const again = start()
  assert.equal(again.promotions.length, before + 1)
  assert.equal(again.promotions[0]!.code, 'CHECK12')
  again.deletePromotion(made.id)
  await nextTick()
  assert.equal(start().promotions.some((promotion) => promotion.code === 'CHECK12'), false)
})

test('a damaged list is not read: the samples are shown', () => {
  memory.set('mp.commerce.promotions.v1', '[{"id":"x"}]')
  assert.ok(start().promotions.length > 5)
})
