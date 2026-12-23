import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  dayStamp, entriesFromFile, hoursText, nextId, preChatDetails, preChatProblem, sourceState, startedLabel,
} from '../../src/chatbot/chatbotSettings.ts'
import type { BusinessHour, PreChatField } from '../../src/stores/useChatbot.ts'

const day = (name: string, open = '09:00', close = '17:00', enabled = true): BusinessHour => ({ day: name, open, close, enabled })

test('a source’s state follows its switch, and one being read says so while it is on', () => {
  assert.equal(sourceState({ status: 'Disabled', enabled: true }), 'Active')
  assert.equal(sourceState({ status: 'Active', enabled: false }), 'Disabled')
  assert.equal(sourceState({ status: 'Indexing', enabled: true }), 'Indexing')
  assert.equal(sourceState({ status: 'Indexing', enabled: false }), 'Disabled')
})

test('the team’s hours read as days with the same hours together', () => {
  const week = [...['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((d) => day(d)), day('Saturday', '10:00', '14:30'), day('Sunday', '10:00', '14:00', false)]
  assert.equal(hoursText(week), 'Monday to Friday, 9:00 AM to 5:00 PM; and Saturday, 10:00 AM to 2:30 PM')
  assert.equal(hoursText([day('Monday'), day('Tuesday', '', '', false), day('Wednesday')]), 'Monday, 9:00 AM to 5:00 PM; and Wednesday, 9:00 AM to 5:00 PM')
  assert.equal(hoursText(week.map((d) => ({ ...d, enabled: false }))), '')
})

const field = (id: number, label: string, type: PreChatField['type'], required = true): PreChatField => ({ id, label, type, placeholder: '', required })
const FIELDS = [field(1, 'First name', 'Text'), field(2, 'Last name', 'Text'), field(3, 'Email', 'Email'), field(4, 'How can we help?', 'Text Area'), field(5, 'Phone', 'Phone', false)]

test('the form before a chat asks again for what is missing or not an email', () => {
  assert.ok(preChatProblem(FIELDS[0]!, '  '))
  assert.ok(preChatProblem(FIELDS[2]!, 'priya'))
  assert.equal(preChatProblem(FIELDS[2]!, ' priya@example.com '), null)
  assert.equal(preChatProblem(FIELDS[4]!, ''), null)
  assert.ok(preChatProblem(FIELDS[4]!, '12'))
})

test('a filled-in form names the visitor, keeps the details and asks the question', () => {
  assert.deepEqual(preChatDetails(FIELDS, { 1: 'Priya', 2: 'Nair', 3: 'priya@example.com', 4: 'Do you ship to Canada?' }), {
    visitor: 'Priya Nair', details: 'First name: Priya\nLast name: Nair\nEmail: priya@example.com', question: 'Do you ship to Canada?',
  })
  assert.equal(preChatDetails(FIELDS, { 3: 'priya@example.com' }).visitor, 'priya@example.com')
})

test('an uploaded file becomes an entry for each heading, else for each paragraph', () => {
  assert.deepEqual(entriesFromFile('help.md', 'Welcome\n\n# Returns\nWithin 30 days.\nUnworn.\n\n## Gift cards\n\nBy email.\n\n## Empty\n'), [
    { title: 'help', text: 'Welcome' }, { title: 'Returns', text: 'Within 30 days. Unworn.' }, { title: 'Gift cards', text: 'By email.' },
  ])
  assert.deepEqual(entriesFromFile('faq.txt', 'One\r\n\r\nTwo\r\nlines'), [{ title: 'faq', text: 'One' }, { title: 'faq', text: 'Two lines' }])
  assert.deepEqual(entriesFromFile('empty.txt', ' \n '), [])
})

test('a kept chat says the day it was held, whatever day it is read', () => {
  const at = new Date(2026, 11, 22, 18, 8).toISOString()
  const read = (y: number, m: number, d: number) => startedLabel(at, new Date(y, m, d, 9)).replace(/\s/g, ' ')
  assert.equal(read(2026, 11, 22), 'Today, 6:08 PM')
  assert.equal(read(2026, 11, 23), 'Yesterday, 6:08 PM')
  assert.equal(read(2026, 11, 25), 'Tue, 6:08 PM')
  assert.equal(read(2026, 11, 30), 'Dec 22, 6:08 PM')
  assert.equal(read(2027, 0, 5), 'Dec 22, 2026, 6:08 PM')
  assert.equal(startedLabel('Today, 10:42 AM'), 'Today, 10:42 AM')
  assert.equal(dayStamp(new Date(2026, 11, 22)), 'Dec 22, 2026')
})

test('a new row’s id is one no other row has', () => {
  assert.equal(nextId([]), 1)
  assert.equal(nextId([{ id: 101 }, { id: 4 }]), 102)
})
