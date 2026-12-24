import { defineStore } from 'pinia'
import { ref } from 'vue'
import { bookingErrors, byTime, freeDays, isBookingList, newBooking, nextNumber, type Booking, type BookingInput } from '@/bookings/bookings'
import { isBookingSetup, type BookingSetup } from '@/bookings/setup'
import type { InstallChannel } from '@/storefront/demoStores/install'
import { keepPerChannel } from './demoKeep'
import { useNotifications } from './useNotifications'
import { SEEDED_DEMO_CHANNELS, demoChannelRecord, demoSnapshotOf } from './useSalesChannels'

// The bookings stores take: what can be booked at each, and what people booked. Only a store Da Vinci
// made has any (src/storeMaker/features.ts); each store's are kept in this browser in slots of its own.
// - The setup comes with the store and is changed by Da Vinci's Publish or on the store's Bookings page.
// - The bookings are history: only "Restore original store" removes them.
// The rules are in src/bookings/.

/** Kept as a record, so that "takes no bookings" is something the browser can remember too. */
interface KeptSetup { setup: BookingSetup | null }
const isKeptSetup = (value: unknown): value is KeptSetup => {
  const kept = value as KeptSetup | null
  return !!kept && typeof kept === 'object' && (kept.setup === null || isBookingSetup(kept.setup))
}

export const useBookingsStore = defineStore('bookings', () => {
  const setups = ref<Record<string, BookingSetup | null>>({})
  const bookings = ref<Record<string, Booking[]>>({})

  /** What the store takes bookings for; null when it takes none. */
  const setupFor = (channelId: string): BookingSetup | null => setups.value[channelId] ?? null
  /** Everything booked at the store, the earliest first. */
  const bookingsFor = (channelId: string): Booking[] => [...(bookings.value[channelId] ?? [])].sort(byTime)
  const bookingById = (channelId: string, id: string): Booking | undefined => bookings.value[channelId]?.find((booking) => booking.id === id)

  const seeded = (channelId: string): BookingSetup | null => demoSnapshotOf(demoChannelRecord(channelId))?.booking ?? null
  const keptSetup = keepPerChannel('booking-setup', 1, isKeptSetup, {
    read: (channelId) => ({ setup: setupFor(channelId) }),
    take: (channelId, saved) => { setups.value[channelId] = saved ? saved.setup : seeded(channelId) },
  })
  const keptBookings = keepPerChannel('bookings', 1, isBookingList, {
    read: (channelId) => bookings.value[channelId] ?? [],
    take: (channelId, saved) => { bookings.value[channelId] = saved ?? [] },
  })

  const attached = new Set<string>()
  function attachStore(channel: Pick<InstallChannel, 'id'>, setup: BookingSetup | null): void {
    if (attached.has(channel.id)) return
    attached.add(channel.id)
    setups.value[channel.id] = setup
    bookings.value[channel.id] = []
    keptSetup.attach(channel.id)
    keptBookings.attach(channel.id)
  }
  // No demo store takes bookings as it starts, but each keeps what is saved for it.
  for (const channel of SEEDED_DEMO_CHANNELS) attachStore(channel, null)

  /** Brings a store in with what this browser saved for it (contract: attachDemo). */
  function attachDemo(channelId: string): void {
    attachStore({ id: channelId }, seeded(channelId))
  }
  /** What can be booked follows the theme the store runs now (contract: reseedDemo). What people booked stays. */
  function reseedDemo(channelId: string): void {
    attachDemo(channelId)
    keptSetup.clear(channelId)
    setups.value[channelId] = seeded(channelId)
    keptSetup.adopt(channelId)
  }
  /** Removes what people booked (contract: restoreDemoHistory, a restore only). */
  function restoreDemoHistory(channelId: string): void {
    attachDemo(channelId)
    keptBookings.clear(channelId)
    bookings.value[channelId] = []
    keptBookings.adopt(channelId)
  }

  /** What can be booked from now on; null: nothing. Bookings that were made stand. */
  function setSetup(channelId: string, setup: BookingSetup | null): void {
    setups.value[channelId] = setup && { ...setup, week: setup.week.map((slot) => ({ ...slot })) }
  }

  /**
   * Books a time. Reads what another tab saved first, so that two people do not get the last place.
   * What stopped it comes back by field.
   */
  function book(channelId: string, input: BookingInput, currency: string): { ok: true; booking: Booking } | { ok: false; errors: ReturnType<typeof bookingErrors> } {
    keptBookings.refresh(channelId)
    const setup = setupFor(channelId)
    const all = bookings.value[channelId] ?? []
    const now = new Date()
    if (!setup) return { ok: false, errors: { date: 'This store takes no bookings now.' } }
    const errors = bookingErrors(input, setup, freeDays(setup, all, now))
    if (Object.keys(errors).length) return { ok: false, errors }
    const booking = newBooking(input, setup, { id: `bk-${now.getTime().toString(36)}-${all.length + 1}`, number: nextNumber(all), channelId, currency, at: now })
    bookings.value[channelId] = [...all, booking]
    keptBookings.save(channelId)
    const channel = demoChannelRecord(channelId)
    if (channel) {
      useNotifications().push({
        id: `booking-${booking.id}`, title: `${booking.name} booked a ${booking.what} at ${channel.name}`,
        to: { name: 'StoreBookings', params: { accountId: channel.accountId, channelId } },
      })
    }
    return { ok: true, booking }
  }

  /** Cancels a booking, and gives its places back. False when there is none to cancel. */
  function cancel(channelId: string, id: string, by: 'shopper' | 'shop'): boolean {
    keptBookings.refresh(channelId)
    const booking = bookingById(channelId, id)
    if (booking?.status !== 'Booked') return false
    Object.assign(booking, { status: 'Canceled', canceledAt: new Date().toISOString(), canceledBy: by })
    keptBookings.save(channelId)
    return true
  }

  return { setupFor, bookingsFor, bookingById, setSetup, book, cancel, attachDemo, reseedDemo, restoreDemoHistory }
})
