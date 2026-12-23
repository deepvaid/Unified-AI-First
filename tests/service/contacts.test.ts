import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contactChoice, contactChoices } from '../../src/service/contacts.ts'
import type { Contact } from '../../src/stores/useContacts.ts'
import type { Ticket } from '../../src/stores/useTickets.ts'

const contact = (firstName: string, lastName: string, email: string, phone = '') => ({ firstName, lastName, email, phone }) as Contact
const ticket = (customer: string, customerEmail: string, folder = 'inbox') => ({ customer, customerEmail, customerPhone: '', folder }) as Ticket

test('a contact is named by what is known of them', () => {
  assert.deepEqual(contactChoice(contact('Nadia', 'Newcomer', 'nadia@example.com', '+1')), { title: 'Nadia Newcomer - nadia@example.com', name: 'Nadia Newcomer', email: 'nadia@example.com', phone: '+1' })
  assert.equal(contactChoice(contact('Nadia', '', '', '+1 416')).title, 'Nadia - +1 416')
  assert.deepEqual(contactChoice(contact('', '', 'only@example.com')), { title: 'only@example.com', name: 'only@example.com', email: 'only@example.com', phone: '' })
})

test('people on tickets come first, each person once, never a spam sender', () => {
  const tickets = [ticket('Sofia', 'sofia@example.com'), ticket('Prize Team', 'win@example.biz', 'spam')]
  const contacts = [contact('Sofia', 'T', 'Sofia@example.com'), contact('Nadia', 'Newcomer', 'nadia@example.com')]
  assert.deepEqual(contactChoices('', tickets, contacts).map(c => c.name), ['Sofia', 'Nadia Newcomer'])
  assert.deepEqual(contactChoices(' NEWC', tickets, contacts).map(c => c.name), ['Nadia Newcomer'])
  assert.equal(contactChoices('', tickets, contacts, 1).length, 1)
})
