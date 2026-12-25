import { amountRefunded } from '@/commerce/orderRules'
import { byThisTime } from '@/commerce/registerSales'
import { HOME_WAREHOUSE, locations } from '@/commerce/stockLocations'
import { slotAt } from '@/storefront/demoStorage'
import { useAccountsStore } from '@/stores/useAccounts'
import { browserStorage, keepInBrowser } from '@/stores/demoKeep'
import { keepOwnRows } from '@/stores/ownRows'
import { defaultRetailSettings, isRetailSettingsBook } from '@/views/Retail/pos/tillSettings'
import type { PaymentsSettings, ReceiptSettings, RetailSettings, TillSettings } from '@/views/Retail/pos/tillSettings'
import { defineStore } from 'pinia'
import { computed, ref, watch, watchEffect } from 'vue'
import { useCommerceStore } from '@/stores/useCommerce'
import { localDateKey } from '@/utils/localDate'
import { useSalesChannelsStore, type SalesChannel } from '@/stores/useSalesChannels'
import {
  RECEIPT_LIBRARY, copyName, copyTemplate, isReceiptTemplate, libraryTemplate, resolveTemplate, section, uniqueName,
  type ReceiptLocation, type ReceiptTemplate,
} from '@/views/Retail/receipts/receiptModel'

/* ── Types ─────────────────────────────────────────────────────── */

export type Country = 'US' | 'CA' | 'AU' | 'NZ'

export interface RetailLocation {
  id: string
  name: string
  address: string
  country: Country
  /** State or province code — sets the register's tax (e.g. BC = GST + PST). */
  region?: string
  /** Printed on receipts. */
  phone?: string
  /** Tax registration printed on receipts: ABN (AU), GST/HST number (CA), GST number (NZ). */
  taxId?: string
  /** Stores sell at a register; warehouses only hold stock. */
  kind: 'store' | 'warehouse'
  registerCount: number
  staffCount: number
  todaysSales: number
  status: 'open' | 'closed'
}

export type DeviceType = 'iPad' | 'iPhone' | 'Android Tablet' | 'Android Phone'
export type RegisterStatus = 'online' | 'offline' | 'syncing'

export interface Register {
  id: string
  name: string
  locationId: string
  deviceType: DeviceType
  deviceModel: string
  appVersion: string
  status: RegisterStatus
  lastSeenAt: string
  pendingOfflineTxns: number
  pairedTerminal?: string
  pairedPrinter?: string
  /** Taken off the floor: it sells nothing until it is paired again. */
  deactivated?: boolean
}

export type StaffRole = 'staff' | 'senior_staff' | 'manager' | 'admin'
export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  staff: 'Staff',
  senior_staff: 'Senior staff',
  manager: 'Manager',
  admin: 'Admin',
}

export interface StaffMember {
  id: string
  name: string
  role: StaffRole
  locationIds: string[]
  pinSet: boolean
  active: boolean
  /** Empty until the first sign-in. */
  lastLoginAt: string
}

/* ── Mock data ────────────────────────────────────────────────── */

const registers: Register[] = [
  { id: 'reg-bondi-1', name: 'Front counter',  locationId: 'loc-bondi',     deviceType: 'iPad',           deviceModel: 'iPad Pro 11"',     appVersion: '1.4.2', status: 'online',  lastSeenAt: '2026-05-23T14:55:00Z', pendingOfflineTxns: 0, pairedTerminal: 'Stripe S700',     pairedPrinter: 'Star mC-Print3' },
  { id: 'reg-bondi-2', name: 'Shop floor',     locationId: 'loc-bondi',     deviceType: 'iPhone',         deviceModel: 'iPhone 15 Pro',    appVersion: '1.4.2', status: 'online',  lastSeenAt: '2026-05-23T14:53:00Z', pendingOfflineTxns: 0, pairedTerminal: 'Tap to Pay',       pairedPrinter: undefined },
  { id: 'reg-bondi-3', name: 'Fitting room',   locationId: 'loc-bondi',     deviceType: 'iPad',           deviceModel: 'iPad Air',          appVersion: '1.4.1', status: 'syncing', lastSeenAt: '2026-05-23T14:48:00Z', pendingOfflineTxns: 3, pairedTerminal: 'Stripe M2',       pairedPrinter: undefined },
  { id: 'reg-chad-1',  name: 'Register 1',     locationId: 'loc-chadstone', deviceType: 'iPad',           deviceModel: 'iPad Pro 12.9"',   appVersion: '1.4.2', status: 'online',  lastSeenAt: '2026-05-23T14:54:00Z', pendingOfflineTxns: 0, pairedTerminal: 'Stripe S700',     pairedPrinter: 'Epson TM-m30III' },
  { id: 'reg-chad-2',  name: 'Register 2',     locationId: 'loc-chadstone', deviceType: 'Android Tablet', deviceModel: 'Galaxy Tab S9',    appVersion: '1.3.9', status: 'offline', lastSeenAt: '2026-05-23T11:12:00Z', pendingOfflineTxns: 7, pairedTerminal: 'Stripe S700',     pairedPrinter: 'Star mC-Print3' },
  { id: 'reg-auck-1',  name: 'Counter',        locationId: 'loc-auckland',  deviceType: 'iPad',           deviceModel: 'iPad Air',         appVersion: '1.4.2', status: 'online',  lastSeenAt: '2026-05-23T14:50:00Z', pendingOfflineTxns: 0, pairedTerminal: 'Stripe M2',       pairedPrinter: 'Star mC-Print3' },
  { id: 'reg-auck-2',  name: 'Floor roaming',  locationId: 'loc-auckland',  deviceType: 'iPhone',         deviceModel: 'iPhone 14',        appVersion: '1.4.2', status: 'online',  lastSeenAt: '2026-05-23T14:51:00Z', pendingOfflineTxns: 0, pairedTerminal: 'Tap to Pay',       pairedPrinter: undefined },
  { id: 'reg-robson-1', name: 'Front counter', locationId: 'loc-robson',    deviceType: 'iPad',           deviceModel: 'iPad Air',         appVersion: '1.4.2', status: 'online',  lastSeenAt: '2026-05-23T14:56:00Z', pendingOfflineTxns: 0, pairedTerminal: 'Stripe S700',     pairedPrinter: 'Star mC-Print3' },
  { id: 'reg-robson-2', name: 'Counter 2',     locationId: 'loc-robson',    deviceType: 'Android Tablet', deviceModel: 'Galaxy Tab S9 FE', appVersion: '1.4.2', status: 'online',  lastSeenAt: '2026-05-23T14:54:00Z', pendingOfflineTxns: 0, pairedTerminal: 'Stripe S700',     pairedPrinter: 'Epson TM-m30III' },
  { id: 'reg-soho-1',  name: 'Flagship 1',     locationId: 'loc-soho',      deviceType: 'iPad',           deviceModel: 'iPad Pro 11"',     appVersion: '1.4.2', status: 'online',  lastSeenAt: '2026-05-23T14:55:00Z', pendingOfflineTxns: 0, pairedTerminal: 'Stripe S700',     pairedPrinter: 'Star mC-Print3' },
  { id: 'reg-soho-2',  name: 'Flagship 2',     locationId: 'loc-soho',      deviceType: 'iPad',           deviceModel: 'iPad Pro 11"',     appVersion: '1.4.2', status: 'online',  lastSeenAt: '2026-05-23T14:52:00Z', pendingOfflineTxns: 0, pairedTerminal: 'Stripe S700',     pairedPrinter: 'Star mC-Print3' },
  { id: 'reg-soho-3',  name: 'Pop-up',         locationId: 'loc-soho',      deviceType: 'iPhone',         deviceModel: 'iPhone 15',        appVersion: '1.4.2', status: 'online',  lastSeenAt: '2026-05-23T14:49:00Z', pendingOfflineTxns: 0, pairedTerminal: 'Tap to Pay',       pairedPrinter: undefined },
  { id: 'reg-soho-4',  name: 'Stockroom',      locationId: 'loc-soho',      deviceType: 'Android Tablet', deviceModel: 'Galaxy Tab A9+',   appVersion: '1.4.1', status: 'syncing', lastSeenAt: '2026-05-23T14:46:00Z', pendingOfflineTxns: 1, pairedTerminal: undefined,          pairedPrinter: undefined },
]

const staff: StaffMember[] = [
  { id: 'assoc-1', name: 'Sienna Mitchell',  role: 'manager',          locationIds: ['loc-bondi'],                       pinSet: true, active: true,  lastLoginAt: '2026-05-23T14:30:00Z' },
  { id: 'assoc-2', name: 'Jake Thompson',    role: 'senior_staff', locationIds: ['loc-bondi', 'loc-chadstone'],       pinSet: true, active: true,  lastLoginAt: '2026-05-23T13:42:00Z' },
  { id: 'assoc-3', name: 'Priya Sharma',     role: 'staff',        locationIds: ['loc-bondi'],                       pinSet: true, active: true,  lastLoginAt: '2026-05-23T14:05:00Z' },
  { id: 'assoc-4', name: 'Marcus Lee',       role: 'manager',          locationIds: ['loc-chadstone'],                   pinSet: true, active: true,  lastLoginAt: '2026-05-23T09:18:00Z' },
  { id: 'assoc-5', name: 'Olivia Walsh',     role: 'staff',        locationIds: ['loc-chadstone'],                   pinSet: false, active: false, lastLoginAt: '2026-05-19T15:20:00Z' },
  { id: 'assoc-6', name: 'Ethan Park',       role: 'senior_staff', locationIds: ['loc-auckland'],                    pinSet: true, active: true,  lastLoginAt: '2026-05-23T11:00:00Z' },
  { id: 'assoc-9', name: 'Noah Tremblay',    role: 'senior_staff', locationIds: ['loc-robson'],                      pinSet: true, active: true,  lastLoginAt: '2026-05-23T14:20:00Z' },
  { id: 'assoc-7', name: 'Ava Brennan',      role: 'manager',          locationIds: ['loc-soho'],                        pinSet: true, active: true,  lastLoginAt: '2026-05-23T13:55:00Z' },
  { id: 'assoc-8', name: 'Daniel Rivera',    role: 'staff',        locationIds: ['loc-soho'],                        pinSet: true, active: true,  lastLoginAt: '2026-05-23T14:11:00Z' },
]

/* ── Store ────────────────────────────────────────────────────── */

export const useRetailStore = defineStore('retail', () => {
  const locationList = ref<RetailLocation[]>([...locations])
  // Registers and staff were last seen on one fixed day in May, so an "online" register read "192d ago".
  // The newest sighting is two minutes old; the gaps between them stay.
  const seenLag = Date.now() - Date.parse('2026-05-23T14:56:00Z') - 120_000
  const recent = (stamp: string): string => new Date(Date.parse(stamp) + seenLag).toISOString()
  const registerList = ref<Register[]>(registers.map((register) => ({ ...register, lastSeenAt: recent(register.lastSeenAt) })))
  const staffList = ref<StaffMember[]>(staff.map((member) => ({ ...member, lastLoginAt: recent(member.lastLoginAt) })))

  /** `ALL_LOCATIONS` is the default scope: retail surfaces show the whole estate
   *  until the rail's location switcher narrows them to one store. */
  const ALL_LOCATIONS = 'all'

  const activeLocationId = ref<string>(ALL_LOCATIONS)
  const activeChannelId = ref<string>('pos-store')
  const offlineMode = ref(false)

  /* ── Payment, receipt and register settings — kept in this browser, per account ── */
  const accounts = useAccountsStore()
  const settingsSlot = slotAt('mp.retail.settings.v1', browserStorage(), isRetailSettingsBook)
  const settingsBook = ref<Record<string, RetailSettings>>(settingsSlot.load() ?? {})
  const settings = computed(() => settingsBook.value[accounts.activeId] ?? defaultRetailSettings())
  function updateSettings(patch: Partial<RetailSettings>) {
    settingsBook.value = { ...settingsBook.value, [accounts.activeId]: { ...settings.value, ...patch } }
  }
  const paymentsSettings = computed(() => settings.value.payments)
  const receiptSettings = computed(() => settings.value.receipts)
  const tillSettings = computed(() => settings.value.till)
  function updatePaymentsSettings(patch: Partial<PaymentsSettings>) { updateSettings({ payments: { ...settings.value.payments, ...patch } }) }
  function updateReceiptSettings(patch: Partial<ReceiptSettings>) { updateSettings({ receipts: { ...settings.value.receipts, ...patch } }) }
  function updateTillSettings(patch: Partial<TillSettings>) { updateSettings({ till: { ...settings.value.till, ...patch } }) }

  /** Registers follow the kept list: one taken off the floor is offline, one back on it is online. */
  function showRegisters(): void {
    for (const register of registerList.value) {
      const off = settings.value.registersOff.includes(register.id)
      if (off === !!register.deactivated) continue
      register.deactivated = off
      register.status = off ? 'offline' : 'online'
    }
  }
  showRegisters()
  // The list too: an account someone signed up for has registers of its own (keepOwnRows, below).
  watch(() => [settings.value.registersOff, registerList.value], showRegisters, { flush: 'sync' })
  keepInBrowser(settingsSlot, () => settingsBook.value, (saved) => { settingsBook.value = saved ?? {} })

  /* ── Receipt templates — the ready-made ones live in the model; these are the merchant's own ── */
  const bondiPromo = copyTemplate(libraryTemplate('standard')!, 'rt-1', 'Standard — Bondi promo', '2026-10-20')
  bondiPromo.description = 'Standard with a spring-sale message under the store details.'
  bondiPromo.sections.splice(1, 0, section('header', { text: 'Spring sale: 30% off tees and hoodies' }))
  const receiptTemplates = ref<ReceiptTemplate[]>([bondiPromo])
  /** POS channel id → template id. A channel with none prints Standard. */
  const receiptAssignments = ref<Record<string, string>>({ 'pos-store': 'standard', 'mall-kiosk-pos': 'compact' })
  let receiptSeq = 2

  // Kept in this browser, so a template survives a reload and its designer link
  // keeps working (the prototype has no backend). Bad or old data is dropped.
  const RECEIPTS_STORAGE_KEY = 'mp.retail.receipts.v1'
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(RECEIPTS_STORAGE_KEY) : null
    const saved = raw ? JSON.parse(raw) as { templates?: unknown[]; assignments?: Record<string, unknown>; seq?: number } : null
    if (saved) {
      if (Array.isArray(saved.templates)) receiptTemplates.value = saved.templates.filter(isReceiptTemplate)
      if (saved.assignments && typeof saved.assignments === 'object') {
        receiptAssignments.value = Object.fromEntries(
          Object.entries(saved.assignments).filter((e): e is [string, string] => typeof e[1] === 'string'),
        )
      }
      const highest = receiptTemplates.value.reduce((n, t) => Math.max(n, Number(t.id.replace('rt-', '')) || 0), 1)
      receiptSeq = Math.max(saved.seq ?? 0, highest + 1)
    }
  } catch {
    // Unreadable or blocked storage: start from the seeded templates
  }
  watch([receiptTemplates, receiptAssignments], () => {
    try {
      window.localStorage.setItem(RECEIPTS_STORAGE_KEY, JSON.stringify({
        templates: receiptTemplates.value,
        assignments: receiptAssignments.value,
        seq: receiptSeq,
      }))
    } catch {
      // Full or blocked storage: the change still applies for this session
    }
  }, { deep: true })

  const today = () => new Date().toISOString().slice(0, 10)
  const allReceiptTemplates = computed(() => [...RECEIPT_LIBRARY, ...receiptTemplates.value])

  function receiptTemplate(id: string): ReceiptTemplate | undefined {
    return receiptTemplates.value.find((t) => t.id === id) ?? libraryTemplate(id)
  }

  /** A new custom template from a ready-made or custom one, or blank (null). */
  function createReceiptTemplate(fromId: string | null): ReceiptTemplate {
    const source = fromId ? receiptTemplate(fromId) ?? null : null
    const taken = allReceiptTemplates.value.map((t) => t.name)
    const name = source ? copyName(source.name, taken) : uniqueName('Untitled receipt', taken)
    const created = copyTemplate(source, `rt-${receiptSeq++}`, name, today())
    receiptTemplates.value.push(created)
    return created
  }

  function updateReceiptTemplate(id: string, next: ReceiptTemplate) {
    const i = receiptTemplates.value.findIndex((t) => t.id === id)
    if (i !== -1) receiptTemplates.value[i] = { ...next, id, source: 'custom', updatedAt: today() }
  }

  function templateForChannel(channelId: string): ReceiptTemplate {
    return resolveTemplate(receiptAssignments.value, receiptTemplates.value, channelId)
  }

  /** Of `channelIds`, the ones that print this template. */
  function channelsUsing(templateId: string, channelIds: string[]): string[] {
    return channelIds.filter((c) => templateForChannel(c).id === templateId)
  }

  /** Exactly these channels print the template; any that stop fall back to Standard. */
  function setReceiptTemplateChannels(templateId: string, channelIds: string[], allChannelIds: string[]) {
    const next = { ...receiptAssignments.value }
    for (const c of allChannelIds) {
      if (channelIds.includes(c)) next[c] = templateId
      else if (templateForChannel(c).id === templateId) next[c] = 'standard'
    }
    receiptAssignments.value = next
  }

  /** A store as its receipts print it. The brand is the merchant's trading name. */
  function receiptLocationFor(locationId: string): ReceiptLocation {
    const loc = locationList.value.find((l) => l.id === locationId) ?? activeLocation.value
    return {
      brand: accounts.signedUp ? accounts.activeAccount.name : 'Maropost Apparel',
      name: loc.name,
      address: loc.address,
      country: loc.country,
      region: loc.region,
      phone: loc.phone,
      taxId: loc.taxId,
    }
  }

  /** Deletes a custom template; the channels that printed it go back to Standard. */
  function deleteReceiptTemplate(id: string) {
    receiptTemplates.value = receiptTemplates.value.filter((t) => t.id !== id)
    const next = { ...receiptAssignments.value }
    for (const [c, t] of Object.entries(next)) if (t === id) next[c] = 'standard'
    receiptAssignments.value = next
  }

  const isAllLocations = computed(() => activeLocationId.value === ALL_LOCATIONS)

  /** Always a concrete location — surfaces that need one (POS, registers) fall
   *  back to the first store while the scope is "all locations". */
  const activeLocation = computed(
    () => locationList.value.find((l) => l.id === activeLocationId.value) ?? locationList.value[0]!,
  )

  /** Location ids in the current scope — every location when scoped to "all". */
  const scopedLocationIds = computed(() =>
    isAllLocations.value ? locationList.value.filter((l) => l.kind === 'store').map((l) => l.id) : [activeLocationId.value],
  )

  const activeChannel = computed<SalesChannel | undefined>(() => {
    const salesStore = useSalesChannelsStore()
    return salesStore.channels.find((c) => c.id === activeChannelId.value)
  })

  /** Selling locations only — warehouses never appear in POS context pickers. */
  const storeLocations = computed(() => locationList.value.filter((l) => l.kind === 'store'))

  function availableContexts(accountId: string): Array<{ channel: SalesChannel; locations: RetailLocation[] }> {
    const salesStore = useSalesChannelsStore()
    return salesStore.offlineStoreChannels(accountId).map((channel) => {
      const ids = channel.offlineStore?.locationIds ?? []
      const locs = ids
        .map((id) => locationList.value.find((l) => l.id === id))
        .filter((l): l is RetailLocation => Boolean(l))
      return { channel, locations: locs }
    })
  }

  function setActiveLocation(id: string) {
    if (id === ALL_LOCATIONS) {
      activeLocationId.value = ALL_LOCATIONS
      return
    }
    if (!locationList.value.some((l) => l.id === id)) return
    activeLocationId.value = id
    const salesStore = useSalesChannelsStore()
    const parent = salesStore.channels.find(
      (c) => c.type === 'offline_store' && c.offlineStore?.locationIds.includes(id),
    )
    if (parent) activeChannelId.value = parent.id
  }

  function setActiveContext(channelId: string, locationId: string) {
    activeChannelId.value = channelId
    if (locationList.value.some((l) => l.id === locationId)) {
      activeLocationId.value = locationId
    }
  }

  function locationName(id: string): string {
    return locationList.value.find((l) => l.id === id)?.name ?? id
  }

  function registerName(id: string): string {
    return registerList.value.find((r) => r.id === id)?.name ?? id
  }

  /** Who a store's register is signed in as: the first of its staff with a PIN. */
  function staffOnRegister(locationId: string): StaffMember {
    return staffList.value.find((a) => a.active && a.pinSet && a.locationIds.includes(locationId)) ?? staffList.value[0]!
  }

  function staffName(id: string): string {
    return staffList.value.find((a) => a.id === id)?.name ?? id
  }

  /* KPIs — scoped to the active location, or the whole estate when scoped to "all".
     Sales live in the shared order store; retail supplies only the scope.

     "Today" is today's sales and the comparisons are with yesterday's up to the same time, counted. (It used to add up
     every sale on record and call it today, with yesterday as 92% of it and typed-in changes.) */
  const kpis = computed(() => {
    const commerce = useCommerceStore()
    const scope = scopedLocationIds.value
    const now = new Date()
    const dayKey = (daysAgo: number) => localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo))
    const on = (date: string) => commerce.posOrders.filter((o) => o.date === date && scope.includes(o.pos?.locationId ?? '') && byThisTime(o, now))
    const day = (date: string) => {
      const txns = on(date)
      const completed = txns.filter((o) => o.status === 'Completed')
      // What was given back on a partly refunded sale is not a sale.
      const sales = completed.reduce((sum, o) => sum + parseFloat(o.total) - amountRefunded(o), 0)
      return {
        sales,
        count: completed.length,
        basket: completed.length ? sales / completed.length : 0,
        refunds: txns.filter((o) => o.paymentStatus === 'Refunded' || o.paymentStatus === 'Partially Refunded').length,
      }
    }
    const today = day(dayKey(0))
    const yesterday = day(dayKey(1))
    const change = (current: number, was: number) => (was ? Math.round(((current - was) / was) * 1000) / 10 : 0)
    const locRegs = registerList.value.filter((r) => scope.includes(r.locationId))
    const onlineRegs = locRegs.filter((r) => r.status === 'online').length
    const offlinePending = locRegs.reduce((s, r) => s + r.pendingOfflineTxns, 0)
    return {
      salesToday: today.sales,
      salesYesterday: yesterday.sales,
      salesTrend: change(today.sales, yesterday.sales),
      txnCountToday: today.count,
      txnCountYesterday: yesterday.count,
      txnTrend: change(today.count, yesterday.count),
      avgBasket: today.basket,
      avgBasketYesterday: yesterday.basket,
      avgBasketTrend: change(today.basket, yesterday.basket),
      returnsToday: today.refunds,
      returnsYesterday: yesterday.refunds,
      registersOnline: onlineRegs,
      registersTotal: locRegs.length,
      offlineTxnsPending: offlinePending,
    }
  })

  // A location's "today" is what its registers have rung up today, kept in step with the orders (a
  // sale rung up at the register now adds to it). The eight locations used to carry typed-in figures
  // that came to $35,000 a day.
  watchEffect(() => {
    const commerce = useCommerceStore()
    const now = new Date()
    const today = localDateKey(now)
    const byLocation = new Map<string, number>()
    for (const order of commerce.posOrders) {
      if (order.date !== today || order.status !== 'Completed' || !order.pos) continue
      byLocation.set(order.pos.locationId, (byLocation.get(order.pos.locationId) ?? 0) + parseFloat(order.total) - amountRefunded(order))
    }
    for (const location of locationList.value) location.todaysSales = Math.round((byLocation.get(location.id) ?? 0) * 100) / 100
  })

  /* Actions */
  /** Registers that sold while the till was offline, and cannot sync before it is back. */
  const cutOff = new Set<string>()

  /** Sends what a register holds. A few seconds later it is online with nothing waiting; one still cut off keeps its queue. */
  function forceResync(registerIds: string[]) {
    const syncing = registerList.value.filter((r) => registerIds.includes(r.id) && !r.deactivated)
    for (const r of syncing) r.status = 'syncing'
    setTimeout(() => {
      for (const r of syncing) {
        if (r.status !== 'syncing') continue
        r.status = cutOff.has(r.id) ? 'offline' : 'online'
        if (cutOff.has(r.id)) continue
        r.pendingOfflineTxns = 0
        r.lastSeenAt = new Date().toISOString()
      }
    }, 2500)
  }

  /** A sale rung up with no connection: it waits on its register. */
  function queueOfflineSale(registerId: string) {
    const r = registerList.value.find((x) => x.id === registerId)
    if (!r) return
    cutOff.add(r.id)
    r.status = 'offline'
    r.pendingOfflineTxns += 1
  }

  function deactivateRegisters(registerIds: string[]) {
    updateSettings({ registersOff: [...new Set([...settings.value.registersOff, ...registerIds])] })
  }

  function pairAgain(registerId: string) {
    updateSettings({ registersOff: settings.value.registersOff.filter((id) => id !== registerId) })
    const r = registerList.value.find((x) => x.id === registerId)
    if (r) r.lastSeenAt = new Date().toISOString()
  }

  /** A new register, online with nothing waiting. */
  function pairRegister(payload: Pick<Register, 'name' | 'locationId' | 'deviceType' | 'pairedTerminal' | 'pairedPrinter'>) {
    registerList.value.push({ ...payload, id: `reg-${Date.now()}`, deviceModel: payload.deviceType, appVersion: '1.4.2', status: 'online', lastSeenAt: new Date().toISOString(), pendingOfflineTxns: 0 })
  }

  function updateStaff(id: string, patch: Pick<StaffMember, 'name' | 'role' | 'locationIds'>) {
    const a = staffList.value.find((x) => x.id === id)
    if (a) Object.assign(a, patch)
  }

  function toggleStaffActive(id: string) {
    const a = staffList.value.find((x) => x.id === id)
    if (a) a.active = !a.active
  }

  function resetPin(id: string) {
    const a = staffList.value.find((x) => x.id === id)
    if (a) a.pinSet = false
  }

  function deleteStaff(ids: string[]) {
    staffList.value = staffList.value.filter((a) => !ids.includes(a.id))
  }

  function addStaff(payload: { name: string; role: StaffRole; locationIds: string[] }) {
    const id = `assoc-${Date.now()}`
    staffList.value.unshift({
      id,
      name: payload.name,
      role: payload.role,
      locationIds: payload.locationIds,
      pinSet: false,
      active: true,
      lastLoginAt: '',
    })
  }

  function addLocation(payload: { name: string; address: string; country: Country }) {
    const id = `loc-${Date.now()}`
    locationList.value.push({
      id,
      name: payload.name,
      address: payload.address,
      country: payload.country,
      kind: 'store',
      registerCount: 0,
      staffCount: 0,
      todaysSales: 0,
      status: 'open',
    })
  }

  /** Back online, the registers that sold in the meantime send their sales. */
  function setOfflineMode(value: boolean) {
    offlineMode.value = value
    if (value) return
    const waiting = [...cutOff]
    cutOff.clear()
    forceResync(waiting)
  }

  // An account someone signed up for starts with one place to keep stock, and its owner. The place goes by
  // the name a product's stock is kept under, so both are the same location.
  keepOwnRows<{ locations: RetailLocation[]; registers: Register[]; staff: StaffMember[] }>('retail', { locations: locationList, registers: registerList, staff: staffList }, (accountId) => ({
    locations: [{ id: HOME_WAREHOUSE, name: HOME_WAREHOUSE, address: '', country: 'US', kind: 'warehouse', registerCount: 0, staffCount: 0, todaysSales: 0, status: 'open' }],
    staff: [{ id: 'owner', name: accounts.accounts.find(({ id }) => id === accountId)?.owner?.name ?? 'Owner', role: 'admin', locationIds: [HOME_WAREHOUSE], pinSet: true, active: true, lastLoginAt: new Date().toISOString() }],
  }))
  // With Retail comes a first store and its register: there is nowhere to sell without them.
  watch(() => accounts.signedUp && accounts.hasSubscription('retail') && !storeLocations.value.length, (needed) => {
    if (!needed) return
    addLocation({ name: 'Main store', address: '', country: 'US' })
    pairRegister({ name: 'Register 1', locationId: storeLocations.value[0]!.id, deviceType: 'iPad' })
  }, { immediate: true })

  return {
    // state
    locationList,
    registerList,
    staffList,
    activeLocationId,
    activeChannelId,
    isAllLocations,
    scopedLocationIds,
    paymentsSettings,
    receiptSettings,
    updatePaymentsSettings,
    updateReceiptSettings,
    tillSettings,
    updateTillSettings,
    receiptTemplates,
    receiptAssignments,
    allReceiptTemplates,
    receiptTemplate,
    createReceiptTemplate,
    updateReceiptTemplate,
    deleteReceiptTemplate,
    templateForChannel,
    channelsUsing,
    setReceiptTemplateChannels,
    receiptLocationFor,
    storeLocations,
    staffOnRegister,
    ALL_LOCATIONS,
    offlineMode,
    // computed
    activeLocation,
    activeChannel,
    kpis,
    // helpers
    locationName,
    registerName,
    staffName,
    availableContexts,
    // actions
    setActiveLocation,
    setActiveContext,
    setOfflineMode,
    forceResync,
    queueOfflineSale,
    deactivateRegisters,
    pairAgain,
    pairRegister,
    updateStaff,
    toggleStaffActive,
    resetPin,
    addStaff,
    deleteStaff,
    addLocation,
  }
})
