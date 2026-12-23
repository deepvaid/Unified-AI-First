// What an inbox's settings give a ticket: sender, sign-off, templates, whose turn, and when a reply is due.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { asPlainText, filledText, nextInTurn, replyDue, replyFrom, signOff, tagValues, templatesFor } from '../../src/service/replies.ts'
import type { ReplyTemplate, SupportEmail } from '../../src/service/model.ts'
import type { Ticket } from '../../src/stores/useTickets.ts'

const ticket = { number: '#1512', subject: 'Size & fit', status: 'New' as const, customer: 'Sofia Thompson', customerEmail: 'sofia@example.com' }
const agent = { name: 'Dee <b>', jobTitle: 'Support executive' }

test('the editor’s HTML reads as plain text', () => {
  assert.equal(asPlainText('<p>Hi,</p><p>One<br>Two</p><p></p><p></p><p>Bye</p>'), 'Hi,\n\nOne\nTwo\n\nBye')
  assert.equal(asPlainText('<p>Bring:</p><ul><li><p>Receipt</p></li><li><p>Box</p></li></ul><p>Then</p>'), 'Bring:\n\n- Receipt\n- Box\n\nThen')
  assert.equal(asPlainText('<ol><li><p>Open</p></li><li><p>Reset</p></li></ol><p>Done</p>'), '1. Open\n2. Reset\n\nDone')
  assert.equal(asPlainText('<p><strong>See</strong> <a target="_blank" href="https://example.com/r">returns</a> or <a href="mailto:a@example.com">a@example.com</a></p>'), 'See returns (https://example.com/r) or a@example.com')
  assert.equal(asPlainText('<p>A &amp; B&nbsp;&lt;3 &#39;ok&#39; &amp;lt;</p>'), "A & B <3 'ok' &lt;")
  assert.equal(asPlainText('<p></p>'), '')
})

test('tags are filled from the ticket and the agent, as text', () => {
  const values = tagValues(ticket, agent)
  assert.equal(filledText('<p>Hi {{CONTACT_FIRST_NAME}},</p><p>“{{TICKET_SUBJECT}}” ({{TICKET_NUMBER}})</p>', values), 'Hi Sofia,\n\n“Size & fit” (#1512)')
  assert.equal(signOff('<p>Best regards,</p><p>{{AGENT_NAME}}<br>{{AGENT_JOB_TITLE}}</p>', values), '\n\nBest regards,\n\nDee <b>\nSupport executive')
  assert.equal(signOff('<p>Bye</p><p>{{AGENT_NAME}}<br>{{AGENT_JOB_TITLE}}</p>', { ...values, AGENT_JOB_TITLE: '' }), '\n\nBye\n\nDee <b>')
  assert.equal(signOff('<p></p>', values), '')
  // Someone known only by an address or a phone number.
  for (const customer of ['sofia@example.com', '+1 416 555 0101', '']) assert.equal(tagValues({ ...ticket, customer }, agent).CONTACT_FIRST_NAME, 'there')
})

test('a reply goes out from a verified address of the inbox, its default unless another is chosen', () => {
  const email = (address: string, status: SupportEmail['status'], isDefault = false): SupportEmail => ({ id: address, inboxId: 'support', name: '', address, status, isDefault })
  const emails = [email('a@example.com', 'Verified'), email('b@example.com', 'Verified', true), email('c@example.com', 'Pending')]
  assert.equal(replyFrom(emails), 'b@example.com')
  assert.equal(replyFrom(emails, 'a@example.com'), 'a@example.com')
  assert.equal(replyFrom(emails, 'c@example.com'), 'b@example.com')
  assert.equal(replyFrom([email('p@example.com', 'Pending', true), emails[0]!]), 'a@example.com')
  assert.equal(replyFrom([emails[2]!]), '')
  assert.equal(replyFrom([]), '')
})

test('an inbox offers its own reply templates and the shared ones', () => {
  const template = (id: string, inboxId: string | null, kind: ReplyTemplate['kind'] = 'reply'): ReplyTemplate => ({ id, name: id, kind, inboxId, body: '', attachments: [], updatedAt: '' })
  const all = [template('shared', null), template('own', 'orders'), template('other', 'support'), template('system', null, 'notification')]
  assert.deepEqual(templatesFor(all, 'orders').map(t => t.id), ['shared', 'own'])
})

test('round robin goes to the agent after the last one', () => {
  const agents = ['Chris', 'Sushant', 'Deepak']
  const given = (assignee: string, createdAt: string) => ({ assignee, createdAt })
  assert.equal(nextInTurn(agents, []), 'Chris')
  assert.equal(nextInTurn(agents, [given('Chris', '2026-12-02'), given('Deepak', '2026-12-01'), given('', '2026-12-03')]), 'Sushant')
  assert.equal(nextInTurn(agents, [given('Deepak', '2026-12-02')]), 'Chris')
  assert.equal(nextInTurn(agents, [given('Someone gone', '2026-12-02')]), 'Chris')
  assert.equal(nextInTurn([], []), '')
})

test('a first reply is due by the inbox’s SLA, until someone replies or the ticket is closed', () => {
  const created = '2026-12-23T09:00:00.000Z'
  const at = Date.parse(created) + 4 * 60 * 60 * 1000
  const said = (role: string, action: string) => ({ id: 1, author: '', role, action, time: created, body: '' }) as Ticket['thread'][number]
  const waiting = { createdAt: created, status: 'New' as const, folder: 'inbox' as const, thread: [said('customer', 'reported via Email'), said('bot', 'replied'), said('note', 'left an internal note')] }
  const minute = 60 * 1000
  assert.deepEqual(replyDue(waiting, 240, at - 61 * minute), { at, state: 'due' })
  assert.equal(replyDue(waiting, 240, at - 60 * minute)?.state, 'soon')
  assert.equal(replyDue(waiting, 240, at)?.state, 'late')
  assert.equal(replyDue(waiting, null, at), null)
  assert.equal(replyDue({ ...waiting, status: 'Closed' }, 240, at), null)
  assert.equal(replyDue({ ...waiting, folder: 'spam' }, 240, at), null)
  assert.equal(replyDue({ ...waiting, thread: [...waiting.thread, said('agent', 'replied')] }, 240, at), null)
  assert.equal(replyDue({ ...waiting, thread: [...waiting.thread, said('agent', 'forwarded')] }, 240, at)?.state, 'late', 'the customer has heard nothing')
})
