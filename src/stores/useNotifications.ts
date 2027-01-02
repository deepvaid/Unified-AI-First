import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { browserStorage } from '@/stores/demoKeep'
import { useAccountsStore } from '@/stores/useAccounts'
import { daysToNow, shiftDays } from '@/utils/sampleDates'
import { incidentAt } from '@/merchandising/syncHealth'

/**
 * Mirrors the real UAT notification centre: plain messages with absolute
 * timestamps and an optional download action (reports/exports). There is
 * deliberately NO severity/classification field — the real system carries
 * none, so the UI renders one generic icon (decided 2026-08-31; the
 * dashboard attention widget keeps its own severity ramp — different data).
 */
export interface AppNotification {
  id: string
  /** The message, e.g. "Custom report allfin generated for 206 campaigns". */
  title: string
  /** Absolute timestamp label, UAT format: "Aug 26, 2026 at 02:40 AM". */
  time: string
  read: boolean
  /** Report/export rows carry a download action. */
  downloadable?: boolean
  /** The authenticated page this notification opens. */
  to?: RouteLocationRaw
}

const DATE_LABEL = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const TIME_LABEL = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit' })

/** UAT timestamp format: "Aug 26, 2026 at 02:40 AM". */
export function formatNotificationTime(date: Date): string {
  return `${DATE_LABEL.format(date)} at ${TIME_LABEL.format(date)}`
}

// The seeded notifications carry fixed times from one week in August, so the bell showed nothing newer
// than three months. They move by whole days so the newest is from the last day; the gaps stay.
const SEED_SHIFT = daysToNow('2026-08-31T02:54:00')
const at = (stamp: string): string => formatNotificationTime(shiftDays(stamp, SEED_SHIFT))
const day = (stamp: string): string => DATE_LABEL.format(shiftDays(stamp, SEED_SHIFT))

/** Told as it happened: true after the store is synced again too. */
const SYNC_ALERT: AppNotification = {
  id: 'n-sync-fashion',
  title: 'Fashion Boutique: 7 of 24 products went missing from search',
  time: formatNotificationTime(incidentAt(Date.now())),
  read: false,
  to: { name: 'MerchandisingChannelProductSync', params: { accountId: '2000290', channelId: 'shopify-fashion' } },
}

const ROWS: AppNotification[] = [
  {
    id: 'n-1',
    title: "Import 10,000 contacts to 'Newsletter Opt-in' started. Emails imported: 9,988",
    time: at('2026-08-31T02:54:00'),
    read: false,
  },
  {
    id: 'n-2',
    title: 'Custom report Recurring SMS messages generated for 14 campaigns',
    time: at('2026-08-26T11:46:00'),
    read: false,
    downloadable: true,
  },
  {
    id: 'n-3',
    title: 'Your web store has been provisioned — welcome aboard',
    time: at('2026-08-26T04:19:00'),
    read: true,
  },
  {
    id: 'n-4',
    title: 'Custom report Holiday campaigns generated for 22 campaigns',
    time: at('2026-08-26T02:40:00'),
    read: false,
    downloadable: true,
  },
  {
    id: 'n-5',
    title: `Export report from ${day('2026-08-26T00:00:00')} to ${day('2026-08-26T00:00:00')} for 'Promotions' campaigns`,
    time: at('2026-08-26T02:40:00'),
    read: false,
    downloadable: true,
  },
  {
    id: 'n-6',
    title: 'Custom report All campaigns generated for 206 campaigns',
    time: at('2026-08-26T02:33:00'),
    read: false,
    downloadable: true,
  },
  {
    id: 'n-7',
    title: `Export report from ${day('2026-08-26T00:00:00')} to ${day('2026-08-26T00:00:00')} for 'Seasonal' campaigns`,
    time: at('2026-08-26T02:32:00'),
    read: false,
    downloadable: true,
  },
  {
    id: 'n-8',
    title: `Export report from ${day('2026-08-26T00:00:00')} to ${day('2026-08-26T00:00:00')} for 'Transactional' campaigns`,
    time: at('2026-08-26T02:31:00'),
    read: true,
    downloadable: true,
  },
  {
    id: 'n-9',
    title: "Import 2,400 contacts to 'POS walk-ins' completed. Emails imported: 2,377",
    time: at('2026-08-25T21:12:00'),
    read: true,
  },
]

const askedAt = new Date()
askedAt.setDate(askedAt.getDate() - 1)
askedAt.setHours(9, 10, 0, 0)
/** The sample request in Settings › Partner access (src/partners/seedsAccess.ts), which came the day before. */
const PARTNER_ASKS: AppNotification = {
  id: 'n-partner-asks',
  title: 'Fennimoor Studio asks to work in Scooter Village',
  time: formatNotificationTime(askedAt),
  read: false,
  to: { name: 'SettingsPartnerAccess', params: { accountId: '2000290' }, query: { open: 'fennimoor-2000290' } },
}

/** Newest first. The alert is from yesterday afternoon and the request from that morning; the first row is from the last day. */
const RECENT: { at: Date; row: AppNotification }[] = [
  { at: incidentAt(Date.now()), row: SYNC_ALERT },
  { at: askedAt, row: PARTNER_ASKS },
  { at: shiftDays('2026-08-31T02:54:00', SEED_SHIFT), row: ROWS[0]! },
]
const SEED: AppNotification[] = [...RECENT.sort((a, b) => b.at.getTime() - a.at.getTime()).map(({ row }) => row), ...ROWS.slice(1)]

// ── What was read, kept per account ──────────────────────────────────────────

const readKey = (accountId: string): string => `mp.notifications.read.v1:${accountId}`

function savedReadIds(accountId: string): string[] {
  try {
    const saved: unknown = JSON.parse(browserStorage()?.getItem(readKey(accountId)) ?? '[]')
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

/** The account a notification's page belongs to; undefined when it opens none. */
function accountOf(to: RouteLocationRaw | undefined): string | undefined {
  const params = to && typeof to === 'object' && 'params' in to ? to.params : undefined
  return typeof params?.accountId === 'string' ? params.accountId : undefined
}

export const useNotifications = defineStore('notifications', () => {
  const accounts = useAccountsStore()
  /** What the app itself has told since it opened, newest first, whichever account it was for. */
  const pushed: AppNotification[] = []
  const readByAccount = new Map<string, Set<string>>()

  function readIn(accountId: string): Set<string> {
    if (!readByAccount.has(accountId)) readByAccount.set(accountId, new Set(savedReadIds(accountId)))
    return readByAccount.get(accountId)!
  }

  function keepRead(ids: string[]): void {
    const read = readIn(accounts.activeId)
    for (const id of ids) read.add(id)
    try {
      browserStorage()?.setItem(readKey(accounts.activeId), JSON.stringify([...read]))
    } catch {
      // Blocked or full: read until the page is closed.
    }
  }

  /** An account's feed. One made by signing up starts empty: the sample rows are the demo business's. */
  function feedFor(accountId: string): AppNotification[] {
    const own = !!accounts.accounts.find((a) => a.id === accountId)?.owner
    const told = own ? pushed.filter((n) => (accountOf(n.to) ?? accountId) === accountId) : pushed
    const read = readIn(accountId)
    return [...told, ...(own ? [] : SEED.filter((n) => (accountOf(n.to) ?? accountId) === accountId))].map((n) => ({ ...n, read: n.read || read.has(n.id) }))
  }

  const items = ref<AppNotification[]>(feedFor(accounts.activeId))
  watch(() => accounts.activeId, (id) => { items.value = feedFor(id) }, { flush: 'sync' })

  const unreadCount = computed(() => items.value.filter((n) => !n.read).length)

  function markRead(id: string) {
    const item = items.value.find((n) => n.id === id)
    if (!item) return
    item.read = true
    keepRead([id])
  }

  function markAllRead() {
    items.value.forEach((n) => {
      n.read = true
    })
    keepRead(items.value.map((n) => n.id))
  }

  /** Adds a notification to the top of the feed. Pushing an id that already exists is a no-op. */
  function push(input: { id: string; title: string; to?: RouteLocationRaw; downloadable?: boolean }): AppNotification {
    const existing = pushed.find((n) => n.id === input.id)
    if (existing) return existing
    const item: AppNotification = { ...input, time: formatNotificationTime(new Date()), read: false }
    pushed.unshift(item)
    items.value = feedFor(accounts.activeId)
    return item
  }

  return { items, unreadCount, markRead, markAllRead, push }
})
