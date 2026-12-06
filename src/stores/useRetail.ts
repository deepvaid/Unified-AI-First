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
  lastLoginAt: string
}

/** How the register takes money. */
export interface PaymentsSettings {
  provider: 'maropost_payments' | 'stripe' | 'adyen'
  tapToPayEnabled: boolean
  surchargeEnabled: boolean
  surchargePct: number
  tippingEnabled: boolean
  tipPresets: number[]
  offlinePaymentsEnabled: boolean
  cashRoundingEnabled: boolean
}

/** How receipts reach the shopper. What's printed on them lives in receipt templates. */
export interface ReceiptSettings {
  defaultDelivery: 'print' | 'email' | 'both' | 'ask'
  emailSubject: string
  giftReceiptsEnabled: boolean
}

/* ── Mock data ────────────────────────────────────────────────── */

const locations: RetailLocation[] = [
  {
    id: 'loc-bondi',
    name: 'Bondi Junction',
    address: '500 Oxford St, Bondi Junction NSW 2022',
    country: 'AU',
    region: 'NSW',
    phone: '+61 2 9387 1000',
    taxId: '12 345 678 901',
    kind: 'store',
    registerCount: 3,
    staffCount: 5,
    todaysSales: 0,
    status: 'open',
  },
  {
    id: 'loc-chadstone',
    name: 'Chadstone',
    address: '1341 Dandenong Rd, Chadstone VIC 3148',
    country: 'AU',
    region: 'VIC',
    phone: '+61 3 9563 3355',
    taxId: '12 345 678 901',
    kind: 'store',
    registerCount: 2,
    staffCount: 4,
    todaysSales: 0,
    status: 'open',
  },
  {
    id: 'loc-auckland',
    name: 'Newmarket',
    address: '277 Broadway, Newmarket, Auckland 1023',
    country: 'NZ',
    phone: '+64 9 520 1000',
    taxId: '123-456-789',
    kind: 'store',
    registerCount: 2,
    staffCount: 3,
    todaysSales: 0,
    status: 'open',
  },
  {
    id: 'loc-robson',
    name: 'Robson Street',
    address: '1025 Robson St, Vancouver BC V6E 1A9',
    country: 'CA',
    region: 'BC',
    phone: '+1 (604) 555-0100',
    taxId: '123456789 RT0001',
    kind: 'store',
    registerCount: 2,
    staffCount: 3,
    todaysSales: 0,
    status: 'open',
  },
  {
    id: 'loc-soho',
    name: 'SoHo Flagship',
    address: '460 Broadway, New York, NY 10013',
    country: 'US',
    region: 'NY',
    phone: '+1 (212) 555-0100',
    kind: 'store',
    registerCount: 4,
    staffCount: 6,
    todaysSales: 0,
    status: 'open',
  },
  {
    id: 'loc-warehouse-fl',
    name: 'Main Warehouse - FL',
    address: '1200 Logistics Pkwy, Orlando FL 32805',
    country: 'US',
    kind: 'warehouse',
    registerCount: 0,
    staffCount: 0,
    todaysSales: 0,
    status: 'open',
  },
  {
    id: 'loc-node-ca',
    name: 'Secondary Node - CA',
    address: '88 Bayfront Way, Oakland CA 94607',
    country: 'US',
    kind: 'warehouse',
    registerCount: 0,
    staffCount: 0,
    todaysSales: 0,
    status: 'open',
  },
  {
    id: 'loc-hub-tx',
    name: 'Retail Hub - TX',
    address: '4400 Commerce St, Dallas TX 75226',
    country: 'US',
    kind: 'warehouse',
    registerCount: 0,
    staffCount: 0,
    todaysSales: 0,
    status: 'open',
  },
]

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

  const paymentsSettings = ref<PaymentsSettings>({
    provider: 'maropost_payments',
    tapToPayEnabled: true,
    surchargeEnabled: false,
    surchargePct: 1.5,
    tippingEnabled: false,
    tipPresets: [5, 10, 15],
    offlinePaymentsEnabled: true,
    cashRoundingEnabled: true,
  })

  const receiptSettings = ref<ReceiptSettings>({
    defaultDelivery: 'ask',
    emailSubject: 'Your receipt from {{store}}',
    giftReceiptsEnabled: true,
  })

  function updatePaymentsSettings(patch: Partial<PaymentsSettings>) {
    paymentsSettings.value = { ...paymentsSettings.value, ...patch }
  }

  function updateReceiptSettings(patch: Partial<ReceiptSettings>) {
    receiptSettings.value = { ...receiptSettings.value, ...patch }
  }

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
      brand: 'Maropost Apparel',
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

  function staffName(id: string): string {
    return staffList.value.find((a) => a.id === id)?.name ?? id
  }

  /* KPIs — scoped to the active location, or the whole estate when scoped to "all".
     Sales live in the shared order store; retail supplies only the scope.

     "Today" is today's sales and the comparisons are with yesterday's, counted. (It used to add up
     every sale on record and call it today, with yesterday as 92% of it and typed-in changes.) */
  const kpis = computed(() => {
    const commerce = useCommerceStore()
    const scope = scopedLocationIds.value
    const now = new Date()
    const dayKey = (daysAgo: number) => localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo))
    const on = (date: string) => commerce.posOrders.filter((o) => o.date === date && scope.includes(o.pos?.locationId ?? ''))
    const day = (date: string) => {
      const txns = on(date)
      const completed = txns.filter((o) => o.status === 'Completed')
      const sales = completed.reduce((sum, o) => sum + parseFloat(o.total), 0)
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
      byLocation.set(order.pos.locationId, (byLocation.get(order.pos.locationId) ?? 0) + parseFloat(order.total))
    }
    for (const location of locationList.value) location.todaysSales = Math.round((byLocation.get(location.id) ?? 0) * 100) / 100
  })

  /* Actions */
  function forceResync(registerIds: string[]) {
    registerList.value.forEach((r) => {
      if (registerIds.includes(r.id)) {
        r.status = 'syncing'
        r.lastSeenAt = new Date().toISOString()
      }
    })
  }

  function deactivateRegisters(registerIds: string[]) {
    registerList.value.forEach((r) => {
      if (registerIds.includes(r.id)) {
        r.status = 'offline'
        r.lastSeenAt = new Date().toISOString()
      }
    })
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
      lastLoginAt: new Date().toISOString(),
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

  function setOfflineMode(value: boolean) {
    offlineMode.value = value
  }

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
    deactivateRegisters,
    toggleStaffActive,
    resetPin,
    addStaff,
    deleteStaff,
    addLocation,
  }
})
