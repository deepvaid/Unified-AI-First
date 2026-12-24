import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bookingErrors, byTime, dateText, dayOf, freeDays, isAhead, isBookingList, newBooking, nextNumber, whenText, type Booking, type BookingInput } from '../../src/bookings/bookings.ts'
import { bookTitle, inOrder, isBookingSetup, lengthText, seatsText, weekText, type BookingSetup } from '../../src/bookings/setup.ts'

const SETUP: BookingSetup = { what: 'class', about: '', week: [{ day: 6, time: '10:00' }, { day: 6, time: '14:00' }], seats: 8, price: 45, minutes: null, phone: 'optional', question: 'Anything we should know?', open: true }
/** Saturday, 9 January 2027, at noon. */
const NOW = new Date(2027, 0, 9, 12, 0)
const INPUT: BookingInput = { date: '2027-01-16', time: '10:00', people: 2, name: 'Ana Reyes', email: 'ana@example.com', phone: '', answer: '' }
const booking = (over: Partial<BookingInput> = {}, status: Booking['status'] = 'Booked'): Booking =>
  ({ ...newBooking({ ...INPUT, ...over }, SETUP, { id: 'b1', number: 'B-1001', channelId: 'c', currency: 'USD', at: NOW }), status })

test('the times ahead: eight weeks, none that has gone by, and what is left at each', () => {
  const days = freeDays(SETUP, [booking(), booking({ people: 5 }), booking({ people: 3 }, 'Canceled')], NOW)
  assert.equal(days.length, 8)
  assert.deepEqual(days[0], { date: '2027-01-09', times: [{ time: '14:00', left: 8 }] }, 'ten o’clock has gone by today')
  assert.deepEqual(days[1], { date: '2027-01-16', times: [{ time: '10:00', left: 1 }, { time: '14:00', left: 8 }] })
  assert.ok(days.every((day) => dayOf(day.date).getDay() === 6))
})

test('clocks that change keep every Saturday', () => {
  const days = freeDays(SETUP, [], new Date(2027, 2, 1, 9, 0)).map((day) => day.date)
  assert.deepEqual(days, ['2027-03-06', '2027-03-13', '2027-03-20', '2027-03-27', '2027-04-03', '2027-04-10', '2027-04-17', '2027-04-24'])
})

test('what stops a booking is said by field', () => {
  const days = freeDays(SETUP, [booking({ people: 7 }), booking({ time: '14:00', people: 8 })], NOW)
  const errors = (over: Partial<BookingInput>, setup = SETUP) => bookingErrors({ ...INPUT, people: 1, ...over }, setup, days)
  assert.deepEqual(errors({}), {})
  assert.equal(errors({ people: 2 }).people, 'There is one place left at that time.')
  assert.equal(errors({ time: '14:00' }).time, 'That time is full. Choose another.')
  assert.deepEqual(Object.keys(errors({ date: '', name: ' ', email: 'ana' })), ['date', 'name', 'email'])
  assert.equal(errors({ people: 0 }).people, 'Say how many people are coming.')
  assert.equal(errors({}, { ...SETUP, phone: 'required' }).phone, 'Enter your phone number.')
  assert.equal(errors({ phone: '12' }).phone, 'Check your phone number.')
  assert.deepEqual(errors({ phone: '+1 520 555 0147' }, { ...SETUP, phone: 'required' }), {})
})

test('a booking keeps what was true when it was made', () => {
  const made = newBooking({ ...INPUT, phone: ' 520 555 0147 ', answer: ' First time! ' }, SETUP, { id: 'b2', number: nextNumber([booking()]), channelId: 'c', currency: 'USD', at: NOW })
  assert.deepEqual([made.number, made.price, made.phone, made.question, made.answer], ['B-1002', 45, '520 555 0147', 'Anything we should know?', 'First time!'])
  assert.equal(newBooking({ ...INPUT, phone: '520' }, { ...SETUP, phone: 'off' }, { id: 'b3', number: 'B-1', channelId: 'c', currency: 'USD', at: NOW }).phone, '')
  assert.ok(isBookingList([made]) && !isBookingList([{ ...made, date: 'soon' }]) && !isBookingList({}))
})

test('how things read', () => {
  assert.equal(whenText({ date: '2027-01-16', time: '10:00' }, NOW), 'Saturday, January 16 at 10 AM')
  assert.equal(dateText('2028-01-01', NOW), 'Saturday, January 1, 2028')
  assert.deepEqual([bookTitle('class'), bookTitle('appointment'), seatsText(1), seatsText(8), lengthText(90), lengthText(60), lengthText(120), lengthText(45)],
    ['Book a class', 'Book an appointment', 'one person at a time', 'up to 8 people', 'an hour and a half', 'an hour', '2 hours', '45 minutes'])
  assert.equal(weekText([0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, time: '12:00' }))), 'every day at noon')
  assert.ok(isAhead({ date: '2027-01-09', time: '14:00' }, NOW) && !isAhead({ date: '2027-01-09', time: '10:00' }, NOW))
  assert.deepEqual([{ date: '2027-01-16', time: '10:00' }, { date: '2027-01-09', time: '14:00' }].sort(byTime)[0]!.date, '2027-01-09')
})

test('a setup is only read back while it is one', () => {
  assert.ok(isBookingSetup(SETUP))
  for (const broken of [null, {}, { ...SETUP, week: [] }, { ...SETUP, week: [{ day: 9, time: '10:00' }] }, { ...SETUP, week: [{ day: 1, time: '25:00' }] }, { ...SETUP, seats: 0 }, { ...SETUP, price: 0 }, { ...SETUP, phone: 'maybe' }]) assert.ok(!isBookingSetup(broken))
  assert.deepEqual(inOrder([{ day: 0, time: '11:00' }, { day: 6, time: '14:00' }, { day: 6, time: '10:00' }, { day: 6, time: '10:00' }]), [{ day: 6, time: '10:00' }, { day: 6, time: '14:00' }, { day: 0, time: '11:00' }])
})
