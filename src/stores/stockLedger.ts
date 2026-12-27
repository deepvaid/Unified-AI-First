import { computed, ref, watch, type Ref } from 'vue'
import type { Order, OrderLineItem, Product, PriceListEntry, ProductVariant } from './useCommerce'
import { browserStorage, keepInBrowser } from './demoKeep'
import { totalStock } from '@/storefront/catalog'
import { slotAt } from '@/storefront/demoStorage'
import { lineImage } from '@/storefront/shopperOrders'
import { HOME_WAREHOUSE, locations } from '@/commerce/stockLocations'
import { demoBarcode } from '@/commerce/barcode'
import { CATALOGUE } from '@/business/catalogue'
import { productPicture } from '@/utils/productPicture'
import { canPost, canSubmit, difference, isGone, isOpen, linesToPost, overlappingCounts, reopen, snapshot, stockStatus, submit, totalUnits, transfer, validUnits } from '@/commerce/stocktake'
import type { Balances, InventoryItem, Movement, Stocktake } from '@/commerce/stocktake'
import { usePlgStore } from './usePlg'
import { useSalesChannelsStore } from './useSalesChannels'
import { adjustmentRequest, requestProblem } from '@/commerce/stockAdjustment'
import { isWebOrderStock, kitUnits, madeFromParts, orderItems, pickUnits, stockedVariant } from '@/commerce/webOrderStock'
import type { TakenUnits, WebOrderStock } from '@/commerce/webOrderStock'
import { heldUnits } from '@/commerce/reservations'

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
// `madeHere` marks what is counted or moved in an account someone signed up for as that account's.
export function stockLedger(products: Ref<Product[]>, prices: Ref<PriceListEntry[]>, madeHere: () => { accountId?: string }) {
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
  // A catalogue product's form is not kept in this browser: after a reload it has its first SKU back, and no
  // sizes. Its stock is kept, one split per product, whichever SKU it was filed under.
  const productOf = (id: string) => Number(/^product-(\d+)-/.exec(id)?.[1] ?? NaN)
  const keptIds = computed(() => new Map(Object.keys(ledger.value.balances).map(id => [productOf(id), id])))
  const keptStock = (p: Product): Balances | undefined => ledger.value.balances[key(p)] ?? ledger.value.balances[keptIds.value.get(p.id) ?? '']
  /** Without `balances`, nothing is kept for the product from here on. */
  function keepStock(p: Product, balances?: Balances) {
    // One figure that is not a count of units would lose the whole ledger on the next start (validLedger).
    if (balances && !Object.values(balances).every(validUnits)) return
    for (const id of Object.keys(ledger.value.balances)) if (productOf(id) === p.id) delete ledger.value.balances[id]
    if (balances) ledger.value.balances[key(p)] = balances
  }
  watch(() => ledger.value.balances, () => {
    for (const p of products.value) {
      const split = keptStock(p)
      const variant = only(p)
      if (!split || p.channelIds?.length || (p.detail?.variantsList?.length && !variant)) continue
      // Its form was saved in this tab, and its stock has changed in another since.
      if (variant) variant.stock = byName(split)
      p.inventory = variant ? totalStock([variant]) : totalUnits(split)
      p.status = stockStatus(p.inventory)
    }
  }, { immediate: true })

  /** A product of an account someone signed up for: none of it is in the demo company's stores and warehouses. */
  const isOwn = (p: Product) => !!p.accountId || !!p.channelIds?.some(id =>
    usePlgStore().signedUp(useSalesChannelsStore().channels.find(channel => channel.id === id)?.accountId ?? ''))

  const inventory = computed(() => {
    const rows: InventoryItem[] = []
    function add(id: string, name: string, sku: string, category: string, locationId: string, stockByLocation: Balances, cost?: number, incoming = 0, imageUrl?: string, barcode = demoBarcode(sku), productId?: number) {
      const inventory = totalUnits(stockByLocation)
      rows.push({ id, productId, name, sku, barcode, category, locationId, stockByLocation, incoming, inventory, status: stockStatus(inventory), cost, imageUrl })
    }
    for (const p of products.value) {
      const variants = p.detail?.variantsList
      const i = Math.abs(p.id - 1000)
      const primary = warehouses[i % warehouses.length]!.id
      // What the catalogue knows of a product, its form saved or not.
      const catalogue = p.channelIds?.length || variants?.length && !only(p) ? undefined : { cost: CATALOGUE[p.id - 1000]?.cost, incoming: (i * 37) % 500 }
      if (variants?.length) {
        for (const v of variants) {
          if (!v.manageInventory) continue
          const split = byLocation(v.stock)
          const gtin = variants.length === 1 ? p.detail?.specs?.find(spec => spec.label === 'GTIN')?.value : undefined
          add(variantKey(p, v), variantName(p, v), v.sku || p.sku, p.category, catalogue && primary in split ? primary : Object.keys(split)[0] ?? (isOwn(p) ? HOME_WAREHOUSE : warehouses[0]!.id), split, Number(v.costPrice) || catalogue?.cost, catalogue?.incoming, lineImage(p, { sku: v.sku, variantId: v.id }), gtin, p.id)
        }
      } else {
        const saved = keptStock(p)
        const kept = saved && totalUnits(saved) === p.inventory ? saved : undefined
        if (isOwn(p)) {
          const split = kept && !locations.some(l => l.id in kept) ? kept : { [HOME_WAREHOUSE]: p.inventory }
          add(key(p), p.name, p.sku, p.category, Object.keys(split)[0] ?? HOME_WAREHOUSE, split, undefined, 0, productPicture(p), undefined, p.id)
        } else add(key(p), p.name, p.sku, p.category, primary, kept ?? splitStock(p.inventory, i, primary), CATALOGUE[p.id - 1000]?.cost, (i * 37) % 500, productPicture(p), undefined, p.id)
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
  /**
   * What is written down about an item that goes by another id by now. A product sold as one thing used
   * to go by its variant, and a catalogue product has its first SKU back after a reload.
   */
  function adoptIds() {
    const rowFor = (id: string) => {
      if (inventoryById.value.has(id)) return undefined
      const p = products.value.find(item => item.id === productOf(id))
      const variant = /:(\d+)$/.exec(id)?.[1]
      return p && (!variant || only(p)?.id === Number(variant)) ? inventoryById.value.get(key(p)) : undefined
    }
    for (const take of ledger.value.counts.filter(isOpen)) {
      for (const line of take.lines) {
        const row = rowFor(line.id)
        if (row && !take.lines.some(other => other.id === row.id)) Object.assign(line, { id: row.id, sku: row.sku, barcode: row.barcode })
      }
    }
    for (const move of ledger.value.history) move.item = (move.item && rowFor(move.item)?.id) || move.item
  }
  adoptIds()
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
  function record(row: Pick<InventoryItem, 'id' | 'sku' | 'name' | 'stockByLocation'>, balances: Balances, actor: string, reason: string, reference?: string, counted = false) {
    for (const [location, after] of Object.entries(balances)) {
      const before = row.stockByLocation[location] ?? 0
      // What nobody has counted yet is expected to be what is there now.
      if (before !== after) for (const line of countsOf(row.id, location)) if (line.counted === null) line.expected = after
      if (before !== after) ledger.value.history.unshift({
        at: new Date().toISOString(), item: row.id, actor, location, before, after, sku: row.sku, name: row.name, reason, reference, ...(counted ? { counted } : {}), ...madeHere(),
      })
    }
  }
  /** `left`: the place that has none any more and never kept the item: written down, and then not one of its places. */
  function write(row: InventoryItem, balances: Balances, actor: string, reason: string, reference?: string, counted = false, left?: string) {
    record(row, balances, actor, reason, reference, counted)
    if (left) delete balances[left]
    const p = products.value.find(item => row.id === key(item) || item.detail?.variantsList.some(v => row.id === variantKey(item, v)))
    const variant = p?.detail?.variantsList.find(v => row.id === variantKey(p, v))
    if (p && variant) {
      variant.stock = byName(balances)
      p.inventory = totalStock(p.detail!.variantsList)
      moveKept(p, row.stockByLocation, balances, left)
    } else if (p) {
      keepStock(p, balances)
      p.inventory = totalUnits(balances)
    } else ledger.value.balances[row.id] = balances
    if (p) p.status = stockStatus(p.inventory)
    if (p) refreshKits(p)
  }
  /**
   * What is kept for a product with variants moves by as much as they did, so what another tab sold of it
   * stays sold. A store's own products are kept with the store.
   */
  function moveKept(p: Product, before: Balances, after: Balances, left?: string) {
    if (p.channelIds?.length || madeFromParts(p)) return
    const kept = keptStock(p)
    keepStock(p, kept ? Object.fromEntries(Object.keys({ ...kept, ...before, ...after }).filter(at => at !== left)
      .map(at => [at, Math.max(0, (kept[at] ?? 0) + (after[at] ?? 0) - (before[at] ?? 0))])) : allStock(stockUnits(p)))
  }
  /** The kits made from this product: as many as their parts still make. */
  function refreshKits(p: Product) {
    for (const kit of products.value) {
      if (!madeFromParts(kit) || !kit.components!.some(part => part.productId === p.id)) continue
      const units = kitUnits(kit, products.value)
      if (!Number.isFinite(units)) continue
      keepStock(kit)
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
  /** `leaves`: the units go back from a place that never kept the item, which is not one of its places then. */
  function transferStock(id: string, to: string, qty: number, from: string, actor: string, leaves = false) {
    const row = inventoryById.value.get(id)
    if (!row) return false
    const split = transfer(row.stockByLocation, from, to, qty)
    if (!split) return false
    write(row, split, actor, 'Transfer', locationName(from) + ' → ' + locationName(to), false, leaves && !split[from] ? from : undefined)
    return true
  }
  /** Units somebody takes off by hand and may not approve themselves. No stock changes. The request's id, or '' when it cannot be sent. */
  function requestAdjustment(id: string, qty: number, location: string, by: string, reason: string, comment = '') {
    const row = inventoryById.value.get(id)
    if (requestProblem(ledger.value.counts, row, location, qty, reason)) return ''
    const take = adjustmentRequest(nextId(), row!, location, qty, by, reason, comment, new Date().toISOString(), ledger.value.history.length)
    ledger.value.counts.unshift({ ...take, ...madeHere() })
    return take.id
  }
  /** What a product keeps stock of: the product itself, or each of its variants. A kit made from its parts keeps none. */
  function stockUnits(p: Product) {
    const variants = p.detail?.variantsList ?? []
    const row = inventoryById.value.get(key(p))
    if (!variants.length) return row && !row.fromParts ? [{ who: 0, id: row.id, sku: row.sku, name: row.name, tracked: true, stockByLocation: { ...row.stockByLocation } }] : []
    return variants.map(v => ({ who: only(p) ? 0 : v.id, id: variantKey(p, v), sku: v.sku || p.sku, name: variantName(p, v), tracked: v.manageInventory, stockByLocation: byLocation(v.stock) }))
  }
  function allStock(units: { stockByLocation: Balances }[]) {
    const total: Balances = {}
    for (const { stockByLocation } of units) for (const [at, n] of Object.entries(stockByLocation)) total[at] = (total[at] ?? 0) + n
    return total
  }
  /**
   * Saves a product's own form, and squares the ledger with it. Stock typed there is written down like
   * any other change by hand, a variant dropped or added with units in it included. Open counts,
   * requests and what moved before stay with their item when its SKU, options or stores change.
   */
  function saveProductForm(p: Product, save: () => void, actor: string) {
    const before = stockUnits(p)
    const inStore = !!p.channelIds?.length
    save()
    const after = stockUnits(p)
    const write = (unit: typeof before[number], was: Balances, now: Balances) => record({ ...unit, stockByLocation: was },
      { ...Object.fromEntries(Object.keys(was).map(at => [at, 0])), ...now }, actor, 'Product edited', undefined, true)
    for (const was of before) {
      const now = after.find(unit => unit.who === was.who)
      if (now) follow(was, now)
      if (now?.tracked) write(now, was.stockByLocation, now.stockByLocation)
      if (!now && was.tracked) write(was, was.stockByLocation, {})
    }
    for (const now of after) if (now.tracked && !before.some(was => was.who === now.who)) write(now, {}, now.stockByLocation)
    // While a store sold it, its stock was kept with the store: what is kept here is from before that.
    if (inStore) keepStock(p)
    moveKept(p, allStock(before), allStock(after))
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
      status: 'In progress', lines: snapshot(rows, location), note: '', ...madeHere() })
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
  /** A register sold units the store did not have: the movements say so, as nothing was taken for them. */
  function noteOversold(id: string, units: number, location: string, actor: string, reference: string) {
    const row = inventoryById.value.get(id)
    if (!row) return
    const held = row.stockByLocation[location] ?? 0
    ledger.value.history.unshift({ at: new Date().toISOString(), item: id, actor, location, before: held, after: held, sku: row.sku, name: row.name,
      reason: `Sold ${units} more than in stock. Recount it.`, reference, ...madeHere() })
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
    return inventoryById.value.get(variant ? variantKey(p, variant) : key(p))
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
  /** What an order holds, item by item and place by place; `orderKey` for one placed at a store's checkout. */
  function heldBy(order: Pick<Order, 'lineItems'>, location: string, orderKey?: string) {
    const record = orderKey === undefined ? undefined : ledger.value.webOrders?.[orderKey] ?? { taken: [] }
    // A sample order's lines name a catalogue product, whose SKU may have been changed since.
    const lines = order.lineItems.map(line => ({ ...line, productId: line.productId ?? 1000 + CATALOGUE.findIndex(p => p.name === line.product) }))
    return heldUnits(lines, products.value, locationKey(location), record).flatMap(({ units, location: at, offCount, ...item }) => {
      const row = rowOf(item)
      return row ? [{ row, qty: units, location: locationName(at), offCount }] : []
    })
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
    if (!row) return { [HOME_WAREHOUSE]: product.inventory }
    return Object.fromEntries(Object.entries(row.stockByLocation).map(([id, qty]) => [locationName(id), qty]))
  }
  // For the orders (useCommerce); the rest is what the store offers its pages.
  const webOrders = { stockedIn, takenAt, heldBy, take: takeWebOrder, putBack: putBackWebOrder, settle: settleWebOrders, forget: forgetWebOrders }
  return { webOrders, soldBeyond, noteOversold, productStock, inventory, inventoryById, adjustStock, requestAdjustment, saveProductForm, adoptIds, forgetStock: (p: Product) => keepStock(p), transferStock, startStocktake, submitStocktake, askForRecount, postStocktake, cancelStocktake,
    stocktakes: computed(() => ledger.value.counts), stockHistory: computed(() => ledger.value.history) }
}
