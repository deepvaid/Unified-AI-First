import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addressError, afterClosing, draftText, hasDraftContent, hasOpenContent, messageEnd, newDraft, withInserted, withMode, withSignature } from '../../src/service/drafts.ts'

const customerEmail = 'sofia@example.com'
const signature = '\n\nBest Regards,\nDeepak Vaidya'
const start = { from: 'support@maropost.com', customerEmail, signature }

test('a box that was only opened holds nothing to keep', () => {
  for (const mode of ['Reply', 'Forward', 'Note'] as const) assert.equal(hasDraftContent(newDraft(mode, start), customerEmail), false, mode)
  const reply = newDraft('Reply', start)
  assert.equal(hasDraftContent({ ...reply, body: `Hi${signature}` }, customerEmail), true)
  assert.equal(hasDraftContent({ ...reply, attachments: ['label.pdf'] }, customerEmail), true)
  assert.equal(hasDraftContent({ ...reply, cc: 'boss@example.com' }, customerEmail), true)
  assert.equal(hasDraftContent({ ...newDraft('Forward', start), to: 'boss@example.com' }, customerEmail), true)
})

test('Reply to Forward keeps the text, and only an untouched To follows', () => {
  const reply = { ...newDraft('Reply', start), body: `Half written${signature}` }
  const forward = withMode(reply, 'Forward', customerEmail)
  assert.deepEqual([forward.body, forward.to], [reply.body, ''], 'a forward never goes to the customer by itself')
  assert.equal(withMode({ ...reply, to: 'boss@example.com' }, 'Forward', customerEmail).to, 'boss@example.com', 'a typed address stays')
})

test('an internal note never turns up in a reply, and neither is lost', () => {
  const reply = { ...newDraft('Reply', start), body: `Half written${signature}`, attachments: ['label.pdf'], cc: 'ana@example.com' }
  const note = withMode(reply, 'Note', customerEmail)
  assert.deepEqual([note.body, note.attachments], ['', []])
  const noted = { ...note, body: 'Customer is difficult', attachments: ['internal.pdf'] }
  const back = withMode(noted, 'Reply', customerEmail)
  assert.deepEqual([back.body, back.attachments, back.to, back.cc], [reply.body, ['label.pdf'], customerEmail, 'ana@example.com'])
  assert.deepEqual([withMode(back, 'Note', customerEmail).body, withMode(back, 'Note', customerEmail).attachments], ['Customer is difficult', ['internal.pdf']])

  const started = withMode({ ...newDraft('Note', start), body: 'Private' }, 'Reply', customerEmail)
  assert.deepEqual([started.body, started.to], [signature, customerEmail], 'a reply opened after a note starts empty, to the customer')
  assert.equal(withMode(noted, 'Forward', customerEmail).to, '', 'a reply turned into a forward by way of a note')
})

test('sending or discarding one side leaves the other', () => {
  const reply = { ...newDraft('Reply', start), body: `Half written${signature}` }
  const note = { ...withMode(reply, 'Note', customerEmail), body: 'Private' }
  assert.deepEqual(afterClosing(note, customerEmail), reply)
  const left = afterClosing(withMode(note, 'Reply', customerEmail), customerEmail)
  assert.deepEqual([left?.mode, left?.body, left?.to], ['Note', 'Private', ''])
  assert.equal(afterClosing(reply, customerEmail), null)
  assert.equal(afterClosing(withMode(newDraft('Reply', start), 'Note', customerEmail), customerEmail), null, 'an empty reply does not come back')
  assert.equal(hasOpenContent(withMode(reply, 'Note', customerEmail), customerEmail), false, 'closing an empty note asks nothing')
  assert.equal(hasDraftContent(withMode(reply, 'Note', customerEmail), customerEmail), true, 'but the waiting reply is kept')
})

test('a renamed agent signs a waiting draft with the new name', () => {
  const draft = withSignature({ ...newDraft('Reply', start), body: `Hi $& there${signature}` }, '\n\nBest Regards,\nDee')
  assert.equal(draft.body, 'Hi $& there\n\nBest Regards,\nDee')
  assert.equal(draftText(draft), 'Hi $& there')
  const waiting = withSignature(withMode(newDraft('Reply', start), 'Note', customerEmail), '\n\nDee')
  assert.equal(withMode(waiting, 'Reply', customerEmail).body, '\n\nDee', 'also behind a note')
})

test('a changed signature, or another inbox’s, neither loses nor doubles text', () => {
  const orders = '\n\nThanks,\nOrders team'
  const reply = { ...newDraft('Reply', start), body: `Hi${signature}\nPS call me` }
  const moved = withSignature(reply, orders)
  assert.equal(moved.body, `Hi${orders}\nPS call me`)
  assert.equal(withSignature(moved, orders).body, moved.body, 'opening it again changes nothing')
  assert.equal(withSignature(moved, signature).body, reply.body, 'and back')

  // The agent took the sign-off out, or wrote over it: their text stays as it is.
  const own = withSignature({ ...reply, body: 'Hi\n\nCheers, D' }, orders)
  assert.equal(own.body, 'Hi\n\nCheers, D')
  assert.equal(draftText(own), 'Hi\n\nCheers, D')

  // The same words higher up are the agent's.
  assert.equal(withSignature({ ...reply, body: `You wrote:${signature}\n\nHi${signature}` }, orders).body, `You wrote:${signature}\n\nHi${orders}`)

  // To an inbox without a signature, and on to one that has one.
  const none = withSignature(reply, '')
  assert.equal(none.body, 'Hi\nPS call me')
  assert.equal(draftText(none), 'Hi\nPS call me')
  assert.equal(withSignature({ ...none, body: 'Hi ' }, orders).body, `Hi${orders}`)
})

test('a note never gets a signature', () => {
  const note = { ...newDraft('Note', { ...start, signature: '' }), body: 'Private' }
  assert.equal(withSignature(note, signature).body, 'Private')
  const quoting = { ...newDraft('Note', start), body: `They wrote:${signature}` }
  assert.equal(withSignature(quoting, '\n\nDee').body, `They wrote:${signature}`)
  const behind = withSignature(withMode({ ...newDraft('Reply', start), body: `Hi${signature}` }, 'Note', customerEmail), '\n\nDee')
  assert.deepEqual([behind.body, behind.waiting?.body], ['', 'Hi\n\nDee'])
})

test('a template goes in after what is written and above the sign-off', () => {
  const reply = newDraft('Reply', start)
  assert.equal(withInserted(reply, 'Your refund is on its way.').body, `Your refund is on its way.${signature}`)
  assert.equal(withInserted({ ...reply, body: `Hi  ${signature}\nPS` }, 'Text').body, `Hi\n\nText${signature}\nPS`)
  assert.equal(withInserted({ ...reply, body: 'No sign-off' }, 'Text').body, 'No sign-off\n\nText')
  assert.equal(withInserted({ ...reply, body: '', signature: '' }, 'Text').body, 'Text')
})

test('addresses are checked one by one', () => {
  assert.equal(addressError(''), '')
  assert.equal(addressError('a@example.com, b@example.com;'), '')
  assert.equal(addressError('a@example.com, asdf'), '“asdf” isn’t an email address.')
})

test('after something is inserted, the writing goes on after it and above the sign-off', () => {
  const signature = '\n\nBest regards,\nDeepak'
  const reply = newDraft('Reply', { from: 'a@example.com', customerEmail: 'b@example.com', signature })
  const inserted = withInserted({ ...reply, body: `Hi ${signature}` }, 'Your refund is on its way.')
  assert.equal(inserted.body.slice(0, messageEnd(inserted)), 'Hi\n\nYour refund is on its way.')
  assert.equal(messageEnd({ body: 'No sign-off', signature }), 11)
})
