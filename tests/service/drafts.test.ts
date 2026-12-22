import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addressError, draftText, hasDraftContent, newDraft, withMode, withSignature } from '../../src/service/drafts.ts'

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

test('changing the kind keeps the text; the sign-off and an untouched To follow', () => {
  const reply = { ...newDraft('Reply', start), body: `Half written${signature}` }
  const note = withMode(reply, 'Note', customerEmail)
  assert.deepEqual([note.body, note.to], ['Half written', ''])
  const back = withMode(note, 'Reply', customerEmail)
  assert.deepEqual([back.body, back.to], [`Half written${signature}`, customerEmail])
  assert.equal(withMode(reply, 'Forward', customerEmail).to, '', 'a forward never goes to the customer by itself')
  assert.equal(withMode({ ...reply, to: 'boss@example.com' }, 'Forward', customerEmail).to, 'boss@example.com', 'a typed address stays')
})

test('a renamed agent signs a waiting draft with the new name', () => {
  const draft = withSignature({ ...newDraft('Reply', start), body: `Hi $& there${signature}` }, '\n\nBest Regards,\nDee')
  assert.equal(draft.body, 'Hi $& there\n\nBest Regards,\nDee')
  assert.equal(draftText(draft), 'Hi $& there')
})

test('addresses are checked one by one', () => {
  assert.equal(addressError(''), '')
  assert.equal(addressError('a@example.com, b@example.com;'), '')
  assert.equal(addressError('a@example.com, asdf'), '“asdf” isn’t an email address.')
})
