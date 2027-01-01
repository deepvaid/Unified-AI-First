// The records as the portal runs them (usePartnerNetwork), in a browser that kept some of them before.
// The stores import each other with '@/', so the resolve hook is registered first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => { memory.set(key, String(value)) }, removeItem: (key: string) => { memory.delete(key) } }
Object.assign(globalThis, { localStorage, window: new EventTarget() })

const { createPinia, setActivePinia } = await import('pinia')
const { usePartnerNetwork } = await import('@/stores/usePartnerNetwork')
const { seedRecord } = await import('@/partners/seeds')
const { PORTAL_KEY, newBook } = await import('@/partners/storage')
const { activeCustomers } = await import('@/partners/referrals')

test('a browser that kept a partner’s record counts its customers from before the portal as the sample does now', () => {
  const sample = seedRecord('quillmark', new Date())
  const kept = { ...sample, earlier: { customers: 20, monthly: 12000 }, themes: [] }
  localStorage.setItem(PORTAL_KEY, JSON.stringify({ ...newBook(), changed: { quillmark: kept } }))
  setActivePinia(createPinia())
  const record = usePartnerNetwork().recordOf('quillmark')
  assert.deepEqual(record.themes, [], 'what was changed stays')
  assert.equal(activeCustomers(record), activeCustomers(sample))
})
