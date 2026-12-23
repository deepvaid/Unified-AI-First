import { computed, ref, watch, type Ref } from 'vue'
import type { Product, PriceListEntry } from './useCommerce'
import { browserStorage, keepInBrowser } from './demoKeep'
import { totalStock } from '@/storefront/catalog'
import { slotAt } from '@/storefront/demoStorage'
import { lineImage } from '@/storefront/shopperOrders'
import { locations } from '@/commerce/stockLocations'
import { demoBarcode } from '@/commerce/barcode'
import { canPost, overlappingCounts, snapshot, stockStatus, totalUnits, transfer, validUnits } from '@/commerce/stocktake'
import type { Balances, InventoryItem, Movement, Stocktake } from '@/commerce/stocktake'

interface Ledger {
  balances: Record<string, Balances>
  counts: Stocktake[]
  history: Movement[]
}
function validLedger(value: unknown): value is Ledger {
  const data = value as Ledger
  return !!data?.balances && Object.values(data.balances).every(b => b && Object.values(b).every(validUnits))
    && Array.isArray(data.counts) && data.counts.every(c => Array.isArray(c?.lines) && typeof c.note === 'string'
      && c.lines.every(l => validUnits(l?.expected) && (l.counted === null || validUnits(l.counted))))
    && Array.isArray(data.history)
}
const warehouses = locations.filter(l => l.kind === 'warehouse')
const stores = locations.filter(l => l.kind === 'store')
const locationKey = (name: string) => locations.find(l => l.name === name)?.id ?? name
const locationName = (id: string) => locations.find(l => l.id === id)?.name ?? id

function splitStock(total: number, index: number, primary: string) {
  const split: Balances = {}
  let left = total
  stores.filter(l => l.id !== 'loc-robson').forEach((store, i) => {
    const n = Math.min(left, Math.floor(total * (0.06 + ((index + i) % 4) * 0.03)))
    split[store.id] = n
    left -= n
  })
  split[primary] = left
  return split
}

// Preserve the register demo's out-of-stock and low-stock examples on first use.
function posStock(sku: string, location: string) {
  const key = sku + ':' + location
  if (key === 'SNEAK-A1-WHT-10:loc-bondi') return 0
  if (key === 'BAG-LTH-BLK:loc-bondi') return 2
  let hash = 0
  for (const char of key) hash = ((hash << 5) - hash) + char.charCodeAt(0)
  const qty = Math.abs(hash) % 41
  return qty < 5 ? 0 : qty
}

// Like the shared Commerce catalogue and Retail price list, this ledger belongs to
// the demo browser. Storefront variants already persist in their channel's product slot.
export function stockLedger(products: Ref<Product[]>, prices: Ref<PriceListEntry[]>) {
  const slot = slotAt('mp.commerce.inventory.v1', browserStorage(), validLedger)
  const ledger = ref<Ledger>(slot.load() ?? { balances: {}, counts: [], history: [] })
  keepInBrowser(slot, () => ledger.value, saved => {
    ledger.value = saved ?? { balances: {}, counts: [], history: [] }
  })
  const key = (p: Product) => 'product-' + p.id + '-' + p.sku
  watch(() => ledger.value.balances, saved => {
    for (const p of products.value) {
      const split = saved[key(p)]
      if (!split || p.detail?.variantsList?.length || p.channelIds?.length) continue
      p.inventory = totalUnits(split)
      p.status = stockStatus(p.inventory)
    }
  }, { immediate: true })

  const inventory = computed(() => {
    const rows: InventoryItem[] = []
    function add(id: string, name: string, sku: string, category: string, locationId: string, stockByLocation: Balances, incoming = 0, imageUrl?: string, barcode = demoBarcode(sku)) {
      const inventory = totalUnits(stockByLocation)
      rows.push({ id, name, sku, barcode, category, locationId, stockByLocation, incoming, inventory, status: stockStatus(inventory), imageUrl })
    }
    for (const p of products.value) {
      const variants = p.detail?.variantsList
      if (variants?.length) {
        for (const v of variants) {
          if (!v.manageInventory) continue
          const split = Object.fromEntries(Object.entries(v.stock).map(([name, n]) => [locationKey(name), n]))
          const label = v.title && variants.length > 1 ? p.name + ' · ' + v.title : p.name
          const gtin = variants.length === 1 ? p.detail?.specs?.find(spec => spec.label === 'GTIN')?.value : undefined
          add(key(p) + ':' + v.id, label, v.sku || p.sku, p.category, Object.keys(split)[0] ?? warehouses[0]!.id, split, 0, lineImage(p, { sku: v.sku, variantId: v.id }), gtin)
        }
      } else {
        const i = Math.abs(p.id - 1000)
        const primary = warehouses[i % warehouses.length]!.id
        const saved = ledger.value.balances[key(p)]
        const split = saved && totalUnits(saved) === p.inventory ? saved : splitStock(p.inventory, i, primary)
        add(key(p), p.name, p.sku, p.category, primary, split, (i * 37) % 500, p.imageUrls?.[0])
      }
    }
    for (const entry of prices.value) {
      const id = 'pos-' + entry.sku
      const split = ledger.value.balances[id] ?? Object.fromEntries(stores.map(l => [l.id, posStock(entry.sku, l.id)]))
      add(id, entry.productName, entry.sku, 'Retail POS', stores[0]!.id, split)
    }
    return rows
  })
  const inventoryById = computed(() => new Map(inventory.value.map(row => [row.id, row])))
  // A count saved before products had barcodes can be scanned too.
  for (const line of ledger.value.counts.flatMap(c => c.lines)) line.barcode ??= inventoryById.value.get(line.id)?.barcode
  function write(row: InventoryItem, balances: Balances, actor: string, reason: string, reference?: string) {
    for (const [location, after] of Object.entries(balances)) {
      const before = row.stockByLocation[location] ?? 0
      if (before !== after) ledger.value.history.unshift({
        at: new Date().toISOString(), actor, location, before, after, sku: row.sku, name: row.name, reason, reference,
      })
    }
    const p = products.value.find(item => row.id === key(item) || item.detail?.variantsList.some(v => row.id === key(item) + ':' + v.id))
    const variant = p?.detail?.variantsList.find(v => row.id === key(p) + ':' + v.id)
    if (p && variant) {
      variant.stock = Object.fromEntries(Object.entries(balances).map(([id, n]) => [locationName(id), n]))
      p.inventory = totalStock(p.detail!.variantsList)
    } else {
      ledger.value.balances[row.id] = balances
      if (p) p.inventory = totalUnits(balances)
    }
    if (p) p.status = stockStatus(p.inventory)
  }
  function adjustStock(id: string, qty: number, location: string, actor: string, reason: string, reference?: string) {
    const row = inventoryById.value.get(id)
    if (!row || !location || !validUnits(qty)) return false
    write(row, { ...row.stockByLocation, [location]: qty }, actor, reason, reference)
    return true
  }
  function transferStock(id: string, to: string, qty: number, from: string, actor: string) {
    const row = inventoryById.value.get(id)
    if (!row) return false
    const split = transfer(row.stockByLocation, from, to, qty)
    if (!split) return false
    write(row, split, actor, 'Transfer', locationName(from) + ' → ' + locationName(to))
    return true
  }
  function startStocktake(rows: InventoryItem[], location: string, scope: string, blind: boolean, owner: string, name = '') {
    if (!location || !rows.length || overlappingCounts(ledger.value.counts, location, rows).length) return ''
    const id = 'ST-' + (1001 + ledger.value.counts.length)
    ledger.value.counts.unshift({ id, name: name.trim(), location, scope, blind, owner, started: new Date().toISOString(),
      status: 'In progress', lines: snapshot(rows, location), note: '' })
    return id
  }
  function postStocktake(id: string, actor: string) {
    const take = ledger.value.counts.find(c => c.id === id)
    const rows = inventoryById.value
    if (!take || !canPost(take, rows)) return false
    for (const line of take.lines) {
      if (line.expected === line.counted) continue
      const row = rows.get(line.id)!
      write(row, { ...row.stockByLocation, [take.location]: line.counted! }, actor, take.note, take.id)
    }
    take.status = 'Completed'
    take.closed = new Date().toISOString()
    take.reviewer = actor
    return true
  }
  function productStock(product: Product) {
    const row = inventoryById.value.get(key(product))
    if (!row) return { 'Main Warehouse': product.inventory }
    return Object.fromEntries(Object.entries(row.stockByLocation).map(([id, qty]) => [locationName(id), qty]))
  }
  return { productStock, inventory, inventoryById, adjustStock, transferStock, startStocktake, postStocktake,
    stocktakes: computed(() => ledger.value.counts), stockHistory: computed(() => ledger.value.history) }
}
