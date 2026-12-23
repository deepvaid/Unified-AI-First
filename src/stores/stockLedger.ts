import { computed, ref, watch, type Ref } from 'vue'
import type { Order, OrderLineItem, Product, PriceListEntry } from './useCommerce'
import { browserStorage, keepInBrowser } from './demoKeep'
import { totalStock } from '@/storefront/catalog'
import { slotAt } from '@/storefront/demoStorage'
import { lineImage } from '@/storefront/shopperOrders'
import { locations } from '@/commerce/stockLocations'
import { demoBarcode } from '@/commerce/barcode'
import { CATALOGUE } from '@/business/catalogue'
import { canPost, canSubmit, difference, isGone, isOpen, linesToPost, overlappingCounts, reopen, snapshot, stockStatus, submit, totalUnits, transfer, validUnits } from '@/commerce/stocktake'
import type { Balances, InventoryItem, Movement, Stocktake } from '@/commerce/stocktake'
import { isWebOrderStock, kitUnits, madeFromParts, orderItems, pickUnits, stockedVariant } from '@/commerce/webOrderStock'
import type { TakenUnits, WebOrderStock } from '@/commerce/webOrderStock'

interface Ledger {
  balances: Record<string, Balances>
  counts: Stocktake[]
  history: Movement[]
  /** Absent until a web order takes stock. */
  webOrders?: WebOrderStock
}
function validLedger(value: unknown): value is Ledger {
  const data = value as Ledger
  return !!data?.balances && Object.values(data.balances).every(b => b && Object.values(b).every(validUnits))
    && Array.isArray(data.counts) && data.counts.every(c => Array.isArray(c?.lines) && typeof c.note === 'string'
      && c.lines.every(l => validUnits(l?.expected) && (l.counted === null || validUnits(l.counted))))
    && Array.isArray(data.history)
    && (data.webOrders === undefined || isWebOrderStock(data.webOrders))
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
    function add(id: string, name: string, sku: string, category: string, locationId: string, stockByLocation: Balances, cost?: number, incoming = 0, imageUrl?: string, barcode = demoBarcode(sku)) {
      const inventory = totalUnits(stockByLocation)
      rows.push({ id, name, sku, barcode, category, locationId, stockByLocation, incoming, inventory, status: stockStatus(inventory), cost, imageUrl })
    }
    for (const p of products.value) {
      const variants = p.detail?.variantsList
      if (variants?.length) {
        for (const v of variants) {
          if (!v.manageInventory) continue
          const split = Object.fromEntries(Object.entries(v.stock).map(([name, n]) => [locationKey(name), n]))
          const label = v.title && variants.length > 1 ? p.name + ' · ' + v.title : p.name
          const gtin = variants.length === 1 ? p.detail?.specs?.find(spec => spec.label === 'GTIN')?.value : undefined
          add(key(p) + ':' + v.id, label, v.sku || p.sku, p.category, Object.keys(split)[0] ?? warehouses[0]!.id, split, Number(v.costPrice) || undefined, 0, lineImage(p, { sku: v.sku, variantId: v.id }), gtin)
        }
      } else {
        const i = Math.abs(p.id - 1000)
        const primary = warehouses[i % warehouses.length]!.id
        const saved = ledger.value.balances[key(p)]
        const split = saved && totalUnits(saved) === p.inventory ? saved : splitStock(p.inventory, i, primary)
        add(key(p), p.name, p.sku, p.category, primary, split, CATALOGUE[p.id - 1000]?.cost, (i * 37) % 500, p.imageUrls?.[0])
        if (madeFromParts(p)) rows[rows.length - 1]!.fromParts = true
      }
    }
    for (const entry of prices.value) {
      const id = 'pos-' + entry.sku
      const split = ledger.value.balances[id] ?? Object.fromEntries(stores.map(l => [l.id, posStock(entry.sku, l.id)]))
      add(id, entry.productName, entry.sku, 'Retail POS', stores[0]!.id, split, entry.cost)
    }
    return rows
  })
  const inventoryById = computed(() => new Map(inventory.value.map(row => [row.id, row])))
  // A count saved before products had barcodes can be scanned too, and one saved before lines had a cost has a value.
  for (const take of ledger.value.counts) {
    // Kits made from their parts are no longer counted (`fromParts`).
    if (isOpen(take)) take.lines = take.lines.filter(line => !inventoryById.value.get(line.id)?.fromParts)
    for (const line of take.lines) {
      line.barcode ??= inventoryById.value.get(line.id)?.barcode
      line.cost ??= inventoryById.value.get(line.id)?.cost
    }
  }
  /** An item's lines in the counts that are open, at one location or anywhere. */
  const countsOf = (id: string, location?: string) => ledger.value.counts
    .filter(take => isOpen(take) && (!location || take.location === location)).flatMap(take => take.lines.filter(line => line.id === id))
  function write(row: InventoryItem, balances: Balances, actor: string, reason: string, reference?: string, counted = false) {
    for (const [location, after] of Object.entries(balances)) {
      const before = row.stockByLocation[location] ?? 0
      // What nobody has counted yet is expected to be what is there now.
      if (before !== after) for (const line of countsOf(row.id, location)) if (line.counted === null) line.expected = after
      if (before !== after) ledger.value.history.unshift({
        at: new Date().toISOString(), item: row.id, actor, location, before, after, sku: row.sku, name: row.name, reason, reference, ...(counted ? { counted } : {}),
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
    // A kit made from this product: as many as its parts still make.
    for (const kit of products.value) {
      if (!p || !madeFromParts(kit) || !kit.components!.some(part => part.productId === p.id)) continue
      const units = kitUnits(kit, products.value)
      if (!Number.isFinite(units)) continue
      delete ledger.value.balances[key(kit)]
      kit.inventory = units
      kit.status = stockStatus(units)
    }
  }
  /** `counted`: someone typed how many there are, not how many came or went. */
  function adjustStock(id: string, qty: number, location: string, actor: string, reason: string, reference?: string, counted = false) {
    const row = inventoryById.value.get(id)
    if (!row || !location || !validUnits(qty)) return false
    write(row, { ...row.stockByLocation, [location]: qty }, actor, reason, reference, counted)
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
  function startStocktake(items: InventoryItem[], location: string, scope: string, blind: boolean, owner: string, name = '') {
    const rows = items.filter(row => !row.fromParts)
    if (!location || !rows.length || overlappingCounts(ledger.value.counts, location, rows).length) return ''
    const id = 'ST-' + (1001 + ledger.value.counts.length)
    ledger.value.counts.unshift({ id, name: name.trim(), location, scope, blind, owner, started: new Date().toISOString(),
      status: 'In progress', lines: snapshot(rows, location), note: '' })
    return id
  }
  function postStocktake(id: string, actor: string) {
    const take = ledger.value.counts.find(c => c.id === id)
    const rows = inventoryById.value
    if (!take || !canPost(take, rows, ledger.value.history)) return false
    for (const line of linesToPost(take, rows)) {
      if (!difference(line)) continue
      // The difference, not the count: goods that moved after it was submitted stay moved.
      const row = rows.get(line.id)!
      write(row, { ...row.stockByLocation, [take.location]: (row.stockByLocation[take.location] ?? 0) + difference(line) }, actor, take.note, take.id)
    }
    close(take, 'Completed', actor)
    return true
  }
  function cancelStocktake(id: string, actor: string) {
    const take = ledger.value.counts.find(c => c.id === id)
    if (!take || !isOpen(take)) return false
    close(take, 'Cancelled', actor)
    return true
  }
  /** A closed count keeps the figures it closed with, whatever happens to its products. */
  function close(take: Stocktake, status: 'Completed' | 'Cancelled', actor: string) {
    for (const line of take.lines) if (line.settled !== undefined && isGone(line, inventoryById.value)) line.leftOut = true
    take.status = status
    take.closed = new Date().toISOString()
    take.reviewer = actor
  }
  function submitStocktake(id: string, by: string) {
    const take = ledger.value.counts.find(c => c.id === id)
    if (!take || !canSubmit(take, inventoryById.value, ledger.value.history)) return false
    submit(take, by, new Date().toISOString(), ledger.value.history.length)
    return true
  }
  /** The approver sends a waiting count back for these lines. */
  function askForRecount(id: string, lineIds: string[], by: string, message: string) {
    const take = ledger.value.counts.find(c => c.id === id)
    const lines = take?.lines.filter(line => lineIds.includes(line.id)) ?? []
    if (!take || take.status !== 'Awaiting approval' || !lines.length) return false
    reopen(take, lines, inventoryById.value)
    take.recount = { by, at: new Date().toISOString(), message: message.trim() }
    return true
  }
  /** A register sold units the store did not have: the movements say so, as nothing was taken for them. */
  function noteOversold(id: string, units: number, location: string, actor: string, reference: string) {
    const row = inventoryById.value.get(id)
    if (!row) return
    const held = row.stockByLocation[location] ?? 0
    ledger.value.history.unshift({ at: new Date().toISOString(), item: id, actor, location, before: held, after: held, sku: row.sku, name: row.name,
      reason: `Sold ${units} more than in stock. Recount it.`, reference })
  }
  /** A sale took fewer units than were sold: the system held too few, so a count that found more cannot just add them. */
  function soldBeyond(id: string, location: string) {
    for (const line of countsOf(id, location)) if (line.counted !== null) line.oversold = true
  }
  // ── Web orders ───────────────────────────────────────────────────
  // An order takes its units as it is placed, once: it is rebuilt from its checkout on every start,
  // and that takes nothing. What it took is remembered here, and given back once: not after the
  // order is cancelled, nor after its store's products are replaced (a restore, another theme).

  function rowOf(item: { productId: number; variantId?: number }) {
    const p = products.value.find(product => product.id === item.productId)
    if (!p) return undefined
    const variant = stockedVariant(p, item)
    return inventoryById.value.get(variant ? key(p) + ':' + variant.id : key(p))
  }
  /** Where what a line buys is kept, by name: its usual location while there is any there. */
  function stockedIn(line: OrderLineItem) {
    const row = orderItems([line], products.value).map(rowOf)[0]
    const at = row && Object.keys(pickUnits(row.stockByLocation, row.locationId, 1))[0]
    return at && locationName(at)
  }
  /** The locations an order, or one of its lines, was taken from, by name. A line's product may be gone since (another theme). */
  function takenAt(orderKey: string, line?: OrderLineItem) {
    const items = line && [line, ...orderItems([line], products.value)]
    const taken = ledger.value.webOrders?.[orderKey]?.taken ?? []
    return [...new Set(taken.filter(t => !items || items.some(i => i.productId === t.productId && i.variantId === t.variantId)).map(t => locationName(t.location)))]
  }
  /** Units past what is there (a backorder) are not taken, so a cancellation never puts them back. */
  function takeWebOrder(orderKey: string, order: Pick<Order, 'orderNumber' | 'salesChannel' | 'channelId' | 'lineItems' | 'fulfilledFromLocation'>) {
    const taken: TakenUnits[] = []
    for (const item of orderItems(order.lineItems, products.value)) {
      const row = rowOf(item)
      if (!row) continue
      for (const [location, units] of Object.entries(pickUnits(row.stockByLocation, locationKey(order.fulfilledFromLocation), item.units))) {
        adjustStock(row.id, row.stockByLocation[location]! - units, location, order.salesChannel, 'Web order', order.orderNumber)
        taken.push({ ...item, units, location })
      }
      if (totalUnits(row.stockByLocation) < item.units) {
        soldBeyond(row.id, locationKey(order.fulfilledFromLocation))
        // It took every unit there was, wherever it was: units a count found elsewhere may be the ones it is owed.
        for (const line of countsOf(row.id)) if (line.counted !== null && line.counted > line.expected) line.oversold = true
      }
    }
    if (taken.length) ledger.value.webOrders = { ...ledger.value.webOrders, [orderKey]: { channelId: order.channelId, taken } }
  }
  /** The order was cancelled before it shipped: what it took goes back where it was. */
  function putBackWebOrder(orderKey: string, orderNumber: string, actor: string) {
    const order = ledger.value.webOrders?.[orderKey]
    if (!order || order.settled) return
    for (const item of order.taken) {
      const row = rowOf(item)
      if (row) adjustStock(row.id, (row.stockByLocation[item.location] ?? 0) + item.units, item.location, actor, 'Web order cancelled', orderNumber)
    }
    order.settled = true
  }
  /** A store's stock is as seeded again: its orders from before put nothing on top of it. */
  function settleWebOrders(channelId: string) {
    for (const order of Object.values(ledger.value.webOrders ?? {})) if (order.channelId === channelId) order.settled = true
  }
  function forgetWebOrders(gone: (orderKey: string) => boolean) {
    const kept = Object.entries(ledger.value.webOrders ?? {})
    const left = kept.filter(([orderKey]) => !gone(orderKey))
    if (left.length < kept.length) ledger.value.webOrders = Object.fromEntries(left)
  }
  function productStock(product: Product) {
    const row = inventoryById.value.get(key(product))
    if (!row) return { 'Main Warehouse': product.inventory }
    return Object.fromEntries(Object.entries(row.stockByLocation).map(([id, qty]) => [locationName(id), qty]))
  }
  // For the orders (useCommerce); the rest is what the store offers its pages.
  const webOrders = { stockedIn, takenAt, take: takeWebOrder, putBack: putBackWebOrder, settle: settleWebOrders, forget: forgetWebOrders }
  return { webOrders, soldBeyond, noteOversold, productStock, inventory, inventoryById, adjustStock, transferStock, startStocktake, submitStocktake, askForRecount, postStocktake, cancelStocktake,
    stocktakes: computed(() => ledger.value.counts), stockHistory: computed(() => ledger.value.history) }
}
