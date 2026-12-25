// The bookings people make at a store: which times are free, what stops a booking, placing and
// canceling one, and how each reads. Pure: "now" is passed in, dates are the shop's own calendar days.

import { inOrder, timeText, type BookingSetup } from './setup.ts'

export type BookingStatus = 'Booked' | 'Canceled'

export interface Booking {
  id: string
  /** "B-1001": what the shopper keeps and the shop asks for. */
  number: string
  channelId: string
  /** What was booked, as it was called then. */
  what: string
  /** "YYYY-MM-DD". */
  date: string
  /** "HH:MM". */
  time: string
  people: number
  name: string
  email: string
  phone: string
  /** The extra question as it was asked, and the answer. */
  question: string
  answer: string
  /** What one person pays, as it was when it was booked; null when it was free. */
  price: number | null
  currency: string
  status: BookingStatus
  /** ISO date-time. */
  createdAt: string
  canceledAt?: string
  canceledBy?: 'shopper' | 'shop'
}

export interface BookingInput {
  date: string
  time: string
  people: number
  name: string
  email: string
  phone: string
  answer: string
}
export type BookingField = keyof BookingInput

/** How far ahead people can book. */
export const WEEKS_AHEAD = 8

export interface FreeTime { time: string; left: number }
export interface FreeDay { date: string; times: FreeTime[] }

const two = (n: number): string => String(n).padStart(2, '0')
const keyOf = (day: Date): string => `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`
/** The calendar day of a "YYYY-MM-DD", never a day off for the time zone. */
export const dayOf = (date: string): Date => new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)))
const clockOf = (now: Date): string => `${two(now.getHours())}:${two(now.getMinutes())}`

/** Seats taken at one time. */
export const takenAt = (bookings: readonly Booking[], date: string, time: string): number =>
  bookings.filter((booking) => booking.status === 'Booked' && booking.date === date && booking.time === time).reduce((sum, booking) => sum + booking.people, 0)

/** The days ahead that have a time, each time with the seats it has left (0 when it is full). Times gone by today are left out. */
export function freeDays(setup: BookingSetup, bookings: readonly Booking[], now: Date): FreeDay[] {
  const days: FreeDay[] = []
  if (!setup.open) return days
  for (let ahead = 0; ahead < WEEKS_AHEAD * 7; ahead++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead)
    const date = keyOf(day)
    const times = inOrder(setup.week).filter((slot) => slot.day === day.getDay() && (ahead > 0 || slot.time > clockOf(now)))
      .map(({ time }) => ({ time, left: Math.max(0, setup.seats - takenAt(bookings, date, time)) }))
    if (times.length) days.push({ date, times })
  }
  return days
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** What stops a booking, by field. */
export function bookingErrors(input: BookingInput, setup: BookingSetup, days: readonly FreeDay[]): Partial<Record<BookingField, string>> {
  const errors: Partial<Record<BookingField, string>> = {}
  const free = days.find((day) => day.date === input.date)
  const slot = free?.times.find((each) => each.time === input.time)
  if (!free) errors.date = 'Choose a day.'
  else if (!slot) errors.time = 'Choose a time.'
  else if (!slot.left) errors.time = 'That time is full. Choose another.'
  if (!Number.isInteger(input.people) || input.people < 1) errors.people = 'Say how many people are coming.'
  else if (slot?.left && input.people > slot.left) errors.people = slot.left === 1 ? 'There is one place left at that time.' : `There are ${slot.left} places left at that time.`
  if (!input.name.trim()) errors.name = 'Enter your name.'
  if (!EMAIL.test(input.email.trim())) errors.email = input.email.trim() ? 'Enter an email address like name@example.com.' : 'Enter your email address.'
  const digits = input.phone.replace(/\D/g, '').length
  if (setup.phone === 'required' && !input.phone.trim()) errors.phone = 'Enter your phone number.'
  else if (setup.phone !== 'off' && input.phone.trim() && (digits < 7 || digits > 15)) errors.phone = 'Check your phone number.'
  return errors
}

const FIRST_NUMBER = 1001
export const nextNumber = (bookings: readonly Booking[]): string => `B-${bookings.reduce((max, booking) => Math.max(max, Number(booking.number.slice(2)) || 0), FIRST_NUMBER - 1) + 1}`

export function newBooking(input: BookingInput, setup: BookingSetup, about: { id: string; number: string; channelId: string; currency: string; at: Date }): Booking {
  return {
    id: about.id, number: about.number, channelId: about.channelId, what: setup.what, date: input.date, time: input.time, people: input.people,
    name: input.name.trim(), email: input.email.trim(), phone: setup.phone === 'off' ? '' : input.phone.trim(),
    question: input.answer.trim() ? setup.question : '', answer: input.answer.trim(),
    price: setup.price, currency: about.currency, status: 'Booked', createdAt: about.at.toISOString(),
  }
}

/** "Saturday, January 9"; with the year when it is another one. */
export function dateText(date: string, now: Date): string {
  const day = dayOf(date)
  return day.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', ...(day.getFullYear() !== now.getFullYear() && { year: 'numeric' }) })
}
/** "Saturday, January 9 at 10 AM". */
export const whenText = (booking: Pick<Booking, 'date' | 'time'>, now: Date): string => `${dateText(booking.date, now)} at ${timeText(booking.time)}`

/** Its time has not come yet. */
export const isAhead = (booking: Pick<Booking, 'date' | 'time'>, now: Date): boolean => `${booking.date} ${booking.time}` > `${keyOf(now)} ${clockOf(now)}`

/** Earliest first. */
export const byTime = (a: Pick<Booking, 'date' | 'time'>, b: Pick<Booking, 'date' | 'time'>): number => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)

export function isBookingList(value: unknown): value is Booking[] {
  return Array.isArray(value) && value.every((booking: Partial<Booking> | null) =>
    !!booking && [booking.id, booking.number, booking.channelId, booking.what, booking.name, booking.email, booking.phone, booking.createdAt].every((each) => typeof each === 'string')
    && /^\d{4}-\d{2}-\d{2}$/.test(booking.date ?? '') && /^\d{2}:\d{2}$/.test(booking.time ?? '') && typeof booking.people === 'number' && (booking.status === 'Booked' || booking.status === 'Canceled'))
}

