import type { Decorator, Meta, StoryObj } from '@storybook/vue3'
import { freeDays, type BookingInput } from '@/bookings/bookings'
import type { BookingSetup } from '@/bookings/setup'
import { useBookingsStore } from '@/stores/useBookings'
import { isolateStorage } from '@/stories/decorators'
import StorefrontBooking from './StorefrontBooking.vue'
import { withStorefront } from './sections/storyContext'

const STORE = 'lumos-demo'
const SETUP: BookingSetup = {
  what: 'design visit', about: 'Bring your floor plan and an hour. We go through the room with you and lay it out together.',
  week: [{ day: 2, time: '10:00' }, { day: 2, time: '14:00' }, { day: 6, time: '11:00' }], seats: 4, price: 25, minutes: 60, phone: 'optional', question: 'Which room is it for?', open: true,
}

/** The store takes these bookings, and `taken` places are gone at its first time. */
const booked = (setup: BookingSetup | null, taken = 0): Decorator => (story) => ({
  components: { story },
  setup() {
    const bookings = useBookingsStore()
    bookings.restoreDemoHistory(STORE)
    bookings.setSetup(STORE, setup)
    const first = setup && taken ? freeDays(setup, [], new Date())[0] : undefined
    const guest: BookingInput = { date: first?.date ?? '', time: first?.times[0]?.time ?? '', people: taken, name: 'Ana Reyes', email: 'ana@example.com', phone: '', answer: '' }
    if (first) bookings.book(STORE, guest, 'USD')
    return {}
  },
  template: '<story />',
})

const meta = {
  title: 'Product/Storefront/StorefrontBooking',
  component: StorefrontBooking,
  tags: ['autodocs'],
  decorators: [booked(SETUP), withStorefront({ channelId: STORE }), isolateStorage],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: `
### Overview
Booking a time with a store (\`/book\`), and one booking's own page (\`/book/:bookingId\`), the link a shopper keeps.
Da Vinci adds it to a store it made (\`src/storeMaker/features.ts\`); the merchant sees who booked, and changes the days,
places and price, on the store's **Bookings** page. Shown on Lumos Home's theme.

### Behavior
- Days are the next eight weeks'. A day or a time with no place left says **Full** and cannot be chosen; a time with
  fewer places than it started with says how many are left.
- The first day with a place is chosen, and its time when there is only one.
- What is missing is said under its field once the form was tried, and the first of them takes the keyboard.
- Nothing is paid here: the page says what it costs, and that it is paid when they come.

The rules are in \`src/bookings/\`. Out of system on purpose (P4-8): it draws with the store's theme variables, not
Marobase tokens.
        `,
      },
    },
  },
} satisfies Meta<typeof StorefrontBooking>

export default meta
type Story = StoryObj<typeof meta>

/** A visit on Tuesdays and Saturdays, four people at a time. */
export const Default: Story = {}

/** One place left at the first time. */
export const NearlyFull: Story = { decorators: [booked(SETUP, 3)] }

/** Free, one person at a time, and a phone number is needed. */
export const OneAtATime: Story = { decorators: [booked({ ...SETUP, what: 'fitting', about: '', seats: 1, price: null, minutes: 30, phone: 'required', question: '' })] }

/** The store takes no new bookings for now. */
export const Closed: Story = { decorators: [booked({ ...SETUP, open: false })] }
