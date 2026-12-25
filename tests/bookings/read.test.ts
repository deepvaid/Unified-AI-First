import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readWeek } from '../../src/bookings/read.ts'
import { weekText } from '../../src/bookings/setup.ts'

const said = (message: string, options = {}) => weekText(readWeek(message, options).week)

test('days and times, as people say them', () => {
  const cases: [string, string][] = [
    ['Saturdays at 10 and 2', 'Saturdays at 10 AM and 2 PM'],
    ['Saturdays at 10 and 2, Sundays at 11', 'Saturdays at 10 AM and 2 PM; Sundays at 11 AM'],
    ['every Saturday, 10am and 2:30pm', 'Saturdays at 10 AM and 2:30 PM'],
    ['on weekends at noon', 'Saturdays and Sundays at noon'],
    ['weekdays 9 to 5', 'Monday to Friday, every hour from 9 AM to 4 PM'],
    ['Monday to Friday from 10 to 1', 'Monday to Friday at 10 AM, 11 AM and noon'],
    ['Mon-Wed at 6pm', 'Monday to Wednesday at 6 PM'],
    ['Tuesday and Thursday evenings at 7', 'Tuesdays and Thursdays at 7 PM'],
    ['every day except Monday at 11', 'Tuesday to Sunday at 11 AM'],
    ['10am and 4pm on Fridays', 'Fridays at 10 AM and 4 PM'],
    ['Fridays 8 and 10pm', 'Fridays at 8 PM and 10 PM'],
    ['Thursday at 18:30', 'Thursdays at 6:30 PM'],
    ['ok so we usually do Saturday mornings around ten, sometimes two', 'Saturdays at 10 AM and 2 PM'],
    ['Wednesdays at half past six', 'Wednesdays at 6:30 PM'],
    ['thursdays at half six', 'Thursdays at 6:30 PM'],
    ['Sundays at 9 in the evening', 'Sundays at 9 PM'],
    ['Fridays at 8 PM and 10 PM', 'Fridays at 8 PM and 10 PM'],
    ['Tuesdays, 9 AM to 11 AM', 'Tuesdays at 9 AM and 10 AM'],
  ]
  for (const [message, week] of cases) assert.equal(said(message), week, message)
})

test('what a week is written as reads back as the same week', () => {
  for (const message of ['Saturdays at 10 and 2, Sundays at 11', 'weekdays 9 to 5', 'every day at noon', 'Mon-Wed at 6:30pm', 'weekends 10 to 4']) {
    const { week } = readWeek(message)
    assert.deepEqual(readWeek(weekText(week), { loose: true }).week, week, weekText(week))
  }
  assert.equal(said('weekdays from 10 to 12', { step: 30 }), 'Monday to Friday, every half hour from 10 AM to 11:30 AM')
  assert.equal(said('Monday to Friday, every half hour from 10 AM to 11:30 AM'), 'Monday to Friday, every half hour from 10 AM to 11:30 AM')
})

test('half an answer is kept as that', () => {
  assert.deepEqual(readWeek('on Saturdays'), { week: [], days: [6], times: [], except: [] })
  assert.deepEqual(readWeek('at 10 and 2'), { week: [], days: [], times: ['10:00', '14:00'], except: [] })
  assert.deepEqual(readWeek('sat and sun', { loose: true }).days, [6, 0])
  assert.deepEqual(readWeek('not on Sundays').except, [0])
})

test('a number that is not a time is left alone', () => {
  for (const message of ['the mug is 28 now', 'add 3 products', 'we sat in the sun', 'two classes', 'make it 10% bolder']) assert.deepEqual(readWeek(message), { week: [], days: [], times: [], except: [] }, message)
  assert.equal(said('2 classes on Saturdays at 10'), 'Saturdays at 10 AM')
})

test('a length sets how far apart the times are', () => {
  assert.equal(said('Saturdays 10 to 4', { step: 90 }), 'Saturdays at 10 AM, 11:30 AM, 1 PM and 2:30 PM')
})
