import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { daysToNow, shiftDays } from '@/utils/sampleDates'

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

const SEED: AppNotification[] = [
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

export const useNotifications = defineStore('notifications', () => {
  const items = ref<AppNotification[]>([...SEED])

  const unreadCount = computed(() => items.value.filter((n) => !n.read).length)

  function markRead(id: string) {
    const item = items.value.find((n) => n.id === id)
    if (item) item.read = true
  }

  function markAllRead() {
    items.value.forEach((n) => {
      n.read = true
    })
  }

  /** Adds a notification to the top of the feed. Pushing an id that already exists is a no-op. */
  function push(input: { id: string; title: string; to?: RouteLocationRaw; downloadable?: boolean }): AppNotification {
    const existing = items.value.find((n) => n.id === input.id)
    if (existing) return existing
    const item: AppNotification = { ...input, time: formatNotificationTime(new Date()), read: false }
    items.value = [item, ...items.value]
    return item
  }

  return { items, unreadCount, markRead, markAllRead, push }
})
