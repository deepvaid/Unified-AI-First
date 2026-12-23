import { computed, ref, watch, type Ref } from 'vue'
import type { Order, OrderLineItem, Product, PriceListEntry, ProductVariant } from './useCommerce'
import { browserStorage, keepInBrowser } from './demoKeep'
import { totalStock } from '@/storefront/catalog'
import { slotAt } from '@/storefront/demoStorage'
import { lineImage } from '@/storefront/shopperOrders'
import { locations } from '@/commerce/stockLocations'
import { demoBarcode } from '@/commerce/barcode'
import { CATALOGUE } from '@/business/catalogue'
import { canPost, canSubmit, difference, isGone, isOpen, linesToPost, overlappingCounts, reopen, snapshot, stockStatus, submit, totalUnits, transfer, validUnits } from '@/commerce/stocktake'
import type { Balances, InventoryItem, Movement, Stocktake } from '@/commerce/stocktake'
import { adjustmentRequest, requestProblem } from '@/commerce/stockAdjustment'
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
  /** The one variant of a product sold as one thing. */
  const only = (p: Product) => (p.detail?.variantsList?.length === 1 && !p.detail.hasVariants ? p.detail.variantsList[0] : undefined)
  /** A product sold as one thing keeps one stock record, before and after its form has been saved. */
  const variantKey = (p: Product, v: Pick<ProductVariant, 'id'>) => (only(p) ? key(p) : key(p) + ':' + v.id)
  const variantName = (p: Product, v: Pick<ProductVariant, 'title'>) => (v.title && p.detail!.variantsList.length > 1 ? p.name + ' · ' + v.title : p.name)
  const byLocation = (stock: Record<string, number>): Balances => Object.fromEntries(Object.entries(stock).map(([name, n]) => [locationKey(name), n]))
  const byName = (balances: Balances) => Object.fromEntries(Object.entries(balances).map(([id, n]) => [locationName(id), n]))
  watch(() => ledger.value.balances, saved => {
    for (const p of products.value) {
      const split = saved[key(p)]
      const variant = only(p)
      if (!split || p.channelIds?.length || (p.detail?.variantsList?.length && !variant)) continue
      // Its form was saved in this tab, and its stock has changed in another since.
      if (variant) variant.stock = byName(split)
      p.inventory = variant ? totalStock([variant]) : totalUnits(split)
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
          const split = byLocation(v.stock)
          const gtin = variants.length === 1 ? p.detail?.specs?.find(spec => spec.label === 'GTIN')?.value : undefined
          add(variantKey(p, v), variantName(p, v), v.sku || p.sku, p.category, Object.keys(split)[0] ?? warehouses[0]!.id, split, Number(v.costPrice) || undefined, 0, lineImage(p, { sku: v.sku, variantId: v.id }), gtin)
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
  /** A product sold as one thing went by its variant once a store sold it or its form was saved. */
  const plainId = (id: string) => (inventoryById.value.has(id) ? id : id.replace(/:\d+$/, ''))
  for (const take of ledger.value.counts) {
    if (isOpen(take)) for (const line of take.lines) if (inventoryById.value.get(plainId(line.id))?.sku === line.sku) line.id = plainId(line.id)
    // Kits made from their parts are no longer counted (`fromParts`).
    if (isOpen(take)) take.lines = take.lines.filter(line => !inventoryById.value.get(line.id)?.fromParts)
    for (const line of take.lines) {
      line.barcode ??= inventoryById.value.get(line.id)?.barcode
      line.cost ??= inventoryById.value.get(line.id)?.cost
    }
  }
  for (const move of ledger.value.history) if (move.item && inventoryById.value.get(plainId(move.item))?.sku === move.sku) move.item = plainId(move.item)
  /** An item's lines in the counts that are open, at one location or anywhere. */
  const countsOf = (id: string, location?: string) => ledger.value.counts
    .filter(take => isOpen(take) && (!location || take.location === location)).flatMap(take => take.lines.filter(line => line.id === id))
  function record(row: Pick<InventoryItem, 'id' | 'sku' | 'name' | 'stockByLocation'>, balances: Balances, actor: string, reason: string, reference?: string, counted = false) {
    for (const [location, after] of Object.entries(balances)) {
      const before = row.stockByLocation[location] ?? 0
      // What nobody has counted yet is expected to be what is there now.
      if (before !== after) for (const line of countsOf(row.id, location)) if (line.counted === null) line.expected = after
      if (before !== after) ledger.value.history.unshift({
        at: new Date().toISOString(), item: row.id, actor, location, before, after, sku: row.sku, name: row.name, reason, reference, ...(counted ? { counted } : {}),
      })
    }
  }
  function write(row: InventoryItem, balances: Balances, actor: string, reason: string, reference?: string, counted = false) {
    record(row, balances, actor, reason, reference, counted)
    const p = products.value.find(item => row.id === key(item) || item.detail?.variantsList.some(v => row.id === variantKey(item, v)))
    const variant = p?.detail?.variantsList.find(v => row.id === variantKey(p, v))
    if (p && variant) {
      variant.stock = byName(balances)
      p.inventory = totalStock(p.detail!.variantsList)
      keepStock(p)
    } else {
      ledger.value.balances[row.id] = balances
      if (p) p.inventory = totalUnits(balances)
    }
    if (p) p.status = stockStatus(p.inventory)
    if (p) refreshKits(p)
  }
  /**
   * What a reload starts a catalogue product from: its form is not kept in this browser, its stock is.
   * A store's own products are kept with the store.
   */
  function keepStock(p: Product) {
    const tracked = p.detail?.variantsList.filter(v => v.manageInventory) ?? []
    if (p.channelIds?.length || !tracked.length) return
    const total: Balances = {}
    for (const v of tracked) for (const [at, n] of Object.entries(byLocation(v.stock))) total[at] = (total[at] ?? 0) + n
    // One figure that is not a count of units would lose the whole ledger on the next start (validLedger).
    if (Object.values(total).every(validUnits)) ledger.value.balances[key(p)] = total
  }
  /** The kits made from this product: as many as their parts still make. */
  function refreshKits(p: Product) {
    for (const kit of products.value) {
      if (!madeFromParts(kit) || !kit.components!.some(part => part.productId === p.id)) continue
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
  /** Units somebody takes off by hand and may not approve themselves. No stock changes. The request's id, or '' when it cannot be sent. */
  function requestAdjustment(id: string, qty: number, location: string, by: string, reason: string, comment = '') {
    const row = inventoryById.value.get(id)
    if (requestProblem(ledger.value.counts, row, location, qty, reason)) return ''
    const take = adjustmentRequest(nextId(), row!, location, qty, by, reason, comment, new Date().toISOString(), ledger.value.history.length)
    ledger.value.counts.unshift(take)
    return take.id
  }
  /** What a product keeps stock of: the product itself, or each of its variants. A kit made from its parts keeps none. */
  function stockUnits(p: Product) {
    const variants = p.detail?.variantsList ?? []
    const row = inventoryById.value.get(key(p))
    if (!variants.length) return row && !row.fromParts ? [{ who: 0, id: row.id, sku: row.sku, name: row.name, tracked: true, stockByLocation: { ...row.stockByLocation } }] : []
    return variants.map(v => ({ who: only(p) ? 0 : v.id, id: variantKey(p, v), sku: v.sku || p.sku, name: variantName(p, v), tracked: v.manageInventory, stockByLocation: byLocation(v.stock) }))
  }
  /**
   * Saves a product's own form, and squares the ledger with it. Stock typed there is written down like
   * any other change by hand, a variant dropped or added with units in it included. Open counts,
   * requests and what moved before stay with their item when its SKU, options or stores change.
   */
  function saveProductForm(p: Product, save: () => void, actor: string) {
    const before = stockUnits(p)
    const oldKey = key(p)
    save()
    // With no variants of its own, its stock is only here, under the SKU.
    if (key(p) !== oldKey && !p.detail?.variantsList.length && before[0]) ledger.value.balances[key(p)] = before[0].stockByLocation
    const after = stockUnits(p)
    for (const was of before) {
      const now = after.find(unit => unit.who === was.who)
      if (now) follow(was, now)
      if (now?.tracked) record({ ...now, stockByLocation: was.stockByLocation }, now.stockByLocation, actor, 'Product edited', undefined, true)
      if (!now && was.tracked) record(was, Object.fromEntries(Object.keys(was.stockByLocation).map(at => [at, 0])), actor, 'Product edited', undefined, true)
    }
    for (const now of after) {
      if (now.tracked && !before.some(was => was.who === now.who)) record({ ...now, stockByLocation: {} }, now.stockByLocation, actor, 'Product edited', undefined, true)
    }
    keepStock(p)
    refreshKits(p)
  }
  /** An item goes by another id or SKU from now on: what is open or already written down is still about it. */
  function follow(was: { id: string; sku: string }, now: { id: string; sku: string }) {
    if (was.id === now.id && was.sku === now.sku) return
    for (const line of countsOf(was.id)) Object.assign(line, { id: now.id, sku: now.sku, barcode: inventoryById.value.get(now.id)?.barcode ?? line.barcode })
    for (const move of ledger.value.history) if (move.item === was.id) move.item = now.id
  }
  const nextId = () => 'ST-' + (1001 + ledger.value.counts.length)
  function startStocktake(items: InventoryItem[], location: string, scope: string, blind: boolean, owner: string, name = '') {
    const rows = items.filter(row => !row.fromParts)
    if (!location || !rows.length || overlappingCounts(ledger.value.counts, location, rows).length) return ''
    const id = nextId()
    ledger.value.counts.unshift({ id, name: name.trim(), location, scope, blind, owner, started: new Date().toISOString(),
      status: 'In progress', lines: snapshot(rows, location), note: '' })
    return id
  }
  function postStocktake(id: string, actor: string) {
    const take = ledger.value.counts.find(c => c.id === id)
    const rows = inventoryById.value
    if (!take || !canPost(take, rows, ledger.value.history)) return false
    for (const line of linesToPost(take, rows)) {
      if (!difference(line)) {
        // Nothing to write down, but a request that waits for this item was about stock this count has found.
        for (const other of countsOf(line.id, take.location)) if (other !== line) other.recounted = true
        continue
      }
      // The difference, not the count: goods that moved after it was submitted stay moved. It is a new
      // total all the same, whatever the note says, so nothing else waiting takes the same units off again.
      const row = rows.get(line.id)!
      write(row, { ...row.stockByLocation, [take.location]: (row.stockByLocation[take.location] ?? 0) + difference(line) }, actor, take.note, take.id, true)
    }
    close(take, 'Completed', actor)
    return true
  }
  /** `answer`: what the approver says when they decline an adjustment. */
  function cancelStocktake(id: string, actor: string, answer = '') {
    const take = ledger.value.counts.find(c => c.id === id)
    if (!take || !isOpen(take)) return false
    if (answer.trim()) take.answer = answer.trim()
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
    if (!take || take.status !== 'Awaiting approval' || take.kind === 'adjustment' || !lines.length) return false
    reopen(take, lines, inventoryById.value)
    take.recount = { by, at: new Date().toISOString(), message: message.trim() }
    return true
  }
  /** A sale took fewer units than were sold: the system held too few, so a count that found more cannot just add them. */
  function soldBeyond(id: string, location: string) {
    for (const line of countsOf(id, location)) if (line.counted !== null) line.oversold = true
  }
  // ── Web orders ───────────────────────────────────────────────────
  // An order takes its units as it is placed, once: it is rebuilt from its checkout on every start,
  // and that takes nothing. What it took is remembered here until the order is cancelled, or its
  // store's products are replaced (a restore, another theme).

  function rowOf(item: { productId: number; variantId?: number }) {
    const p = products.value.find(product => product.id === item.productId)
    if (!p) return undefined
    const variant = stockedVariant(p, item)
    return inventoryById.value.get(variant ? variantKey(p, variant) : key(p))
  }
  /** Where what a line buys is kept, by name: its usual location while there is any there. */
  function stockedIn(line: OrderLineItem) {
    const row = orderItems([line], products.value).map(rowOf)[0]
    const at = row && Object.keys(pickUnits(row.stockByLocation, row.locationId, 1))[0]
    return at && locationName(at)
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
    for (const item of ledger.value.webOrders?.[orderKey]?.taken ?? []) {
      const row = rowOf(item)
      if (row) adjustStock(row.id, (row.stockByLocation[item.location] ?? 0) + item.units, item.location, actor, 'Web order cancelled', orderNumber)
    }
    forgetWebOrders(kept => kept === orderKey)
  }
  function forgetWebOrders(gone: (orderKey: string, channelId: string | null) => boolean) {
    const kept = Object.entries(ledger.value.webOrders ?? {})
    const left = kept.filter(([orderKey, order]) => !gone(orderKey, order.channelId))
    if (left.length < kept.length) ledger.value.webOrders = Object.fromEntries(left)
  }
  function productStock(product: Product) {
    const row = inventoryById.value.get(key(product))
    if (!row) return { 'Main Warehouse': product.inventory }
    return Object.fromEntries(Object.entries(row.stockByLocation).map(([id, qty]) => [locationName(id), qty]))
  }
  // For the orders (useCommerce); the rest is what the store offers its pages.
  const webOrders = { stockedIn, take: takeWebOrder, putBack: putBackWebOrder, forget: forgetWebOrders }
  return { webOrders, soldBeyond, productStock, inventory, inventoryById, adjustStock, requestAdjustment, saveProductForm, transferStock, startStocktake, submitStocktake, askForRecount, postStocktake, cancelStocktake,
    stocktakes: computed(() => ledger.value.counts), stockHistory: computed(() => ledger.value.history) }
}
