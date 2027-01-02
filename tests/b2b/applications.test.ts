import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  APPLICATION_STATUSES, addNote, allowedActions, applicationErrors, applicationsOf, applyProblem, approve, assign, businessName,
  canReapply, daysWaiting, duplicateHints, isApplicationList, isOpen, isRevoked, reapplyFrom, reject, reopen,
  revoke, savedApplication, sharedReason, standingApplication, statusLabel, submit, tradeBuyer, withdraw,
} from '../../src/b2b/applications.ts'
import type { ApplicationInput, SavedApplication, TradeApplication } from '../../src/b2b/applications.ts'
import { DEFAULT_TRADE_SETTINGS, copySettings, isTradeSettings } from '../../src/b2b/settings.ts'
import type { TradeSettings } from '../../src/b2b/settings.ts'
import { PLACES, beIn } from '../support/places.ts'

const STORE = 'vitaheal-demo'
const MERCHANT = 'Maja Lindqvist'
const DAY1 = '2026-12-01T10:00:00.000Z'
const DAY2 = '2026-12-02T09:30:00.000Z'
const DAY3 = '2026-12-03T14:15:00.000Z'

const SETTINGS: TradeSettings = { ...copySettings(DEFAULT_TRADE_SETTINGS), enabled: true, terms: { text: 'Trade terms.', version: '2026-12' }, reapply: { when: 'after-days', days: 30 } }

/** A complete form from a gym. */
function form(changes: Partial<ApplicationInput> = {}): ApplicationInput {
  return {
    applicant: { email: 'marcus.reed@example.com', firstName: 'Marcus', lastName: 'Reed', phone: '+1 512 555 0142' },
    business: { legalName: 'Riverbend Strength & Conditioning LLC', tradingName: 'Riverbend Strength', type: 'company', industry: 'Gym', website: '', taxId: '74-5550142' },
    address: { line1: '1200 East 6th Street', city: 'Austin', region: 'TX', postalCode: '78702', country: 'United States' },
    termsAccepted: true,
    marketingConsent: false,
    ...changes,
  }
}

function applied(id = 'ta-1', changes: Partial<ApplicationInput> = {}, channelId = STORE, now = DAY1): TradeApplication {
  return submit(form(changes), { id, channelId, termsVersion: SETTINGS.terms.version, now })
}

const texts = (app: TradeApplication) => app.timeline.map((event) => event.text)

// ── Applying ─────────────────────────────────────────────────────────────────

test('a sent form starts a pending application that keeps the terms version, when they were accepted, and who applied', () => {
  const app = applied('ta-1', { applicant: { email: '  marcus.reed@example.com ', firstName: ' Marcus', lastName: 'Reed ', phone: '' }, marketingConsent: true })
  assert.equal(app.status, 'Pending')
  assert.equal(app.channelId, STORE)
  assert.equal(app.applicant.email, 'marcus.reed@example.com')
  assert.equal(app.termsVersion, '2026-12')
  assert.equal(app.termsAcceptedAt, DAY1)
  assert.equal(app.submittedAt, DAY1)
  assert.equal(app.marketingConsent, true)
  assert.equal('termsAccepted' in app, false)
  assert.deepEqual(app.timeline, [{ at: DAY1, actor: 'applicant', by: 'Marcus Reed', text: 'Applied for a business account' }])
  assert.deepEqual(app.internalNotes, [])
  assert.equal(businessName(app), 'Riverbend Strength')
  assert.equal(isOpen(app), true)
  assert.ok(isApplicationList([app]))
  assert.equal(isApplicationList([{ ...app, status: 'Lost' }]), false)
})

test('a complete form has no errors; name, email, legal name, type, address and the terms are always needed', () => {
  assert.deepEqual(applicationErrors(form(), SETTINGS), {})
  const empty = applicationErrors({
    applicant: { email: '', firstName: ' ', lastName: '', phone: '' },
    business: { legalName: '', tradingName: '', type: 'charity' as never, industry: '', website: '', taxId: '' },
    address: { line1: '', city: '', region: '', postalCode: '', country: '' },
    termsAccepted: false,
    marketingConsent: false,
  }, SETTINGS)
  assert.deepEqual(Object.keys(empty).sort(), ['addressLine1', 'businessType', 'city', 'country', 'email', 'firstName', 'lastName', 'legalName', 'postalCode', 'terms'])
  assert.equal(empty.terms, 'Accept the trade terms to apply.')
})

test('an email must look like one', () => {
  const emailError = (email: string) => applicationErrors(form({ applicant: { ...form().applicant, email } }), SETTINGS).email
  assert.equal(emailError('marcus.reed'), 'Enter an email address like name@example.com.')
  assert.equal(emailError('marcus@example'), 'Enter an email address like name@example.com.')
  assert.equal(emailError(' marcus.reed@example.com '), undefined)
})

test('the store decides which other fields are required; marketing consent never is', () => {
  const bare = form({
    applicant: { ...form().applicant, phone: '' },
    business: { ...form().business, tradingName: '', industry: '', website: '', taxId: '' },
    marketingConsent: false,
  })
  assert.deepEqual(applicationErrors(bare, SETTINGS), {})
  const strict = { requiredFields: ['phone', 'tradingName', 'industry', 'website', 'taxId'] as TradeSettings['requiredFields'] }
  assert.deepEqual(Object.keys(applicationErrors(bare, strict)).sort(), ['industry', 'phone', 'taxId', 'tradingName', 'website'])
  assert.deepEqual(applicationErrors(bare, { requiredFields: ['taxId'] }), { taxId: 'Enter the business’s tax ID.' })
})

test('saved settings are read back only when they look like settings', () => {
  assert.ok(isTradeSettings(JSON.parse(JSON.stringify(SETTINGS))))
  assert.equal(isTradeSettings({ ...SETTINGS, reapply: { when: 'never', days: 1 } }), false)
  assert.equal(isTradeSettings({ ...SETTINGS, requiredFields: ['shoeSize'] }), false)
  assert.equal(isTradeSettings(null), false)
  assert.equal(DEFAULT_TRADE_SETTINGS.enabled, false)
  const copy = copySettings(SETTINGS)
  copy.requiredFields.push('phone')
  copy.terms.text = 'Changed'
  assert.deepEqual([SETTINGS.requiredFields, SETTINGS.terms.text], [[], 'Trade terms.'])
})

// ── What each side can do ────────────────────────────────────────────────────

test('what the merchant and the applicant can do follows the status', () => {
  const pending = applied()
  const approved = approve(pending, { group: 'Wholesale' }, MERCHANT, DAY2)
  const rejected = reject(pending, { reason: 'Not a business we supply', shareReason: true }, MERCHANT, DAY2)
  const withdrawn = withdraw(pending, DAY2)
  const revoked = revoke(approved, '', MERCHANT, DAY3)
  assert.deepEqual([pending, approved, rejected, withdrawn, revoked].map((app) => allowedActions(app, 'merchant')),
    [['approve', 'reject', 'assign', 'note'], ['revoke', 'note'], ['reopen', 'note'], ['reopen', 'note'], ['reopen', 'note']])
  assert.deepEqual([pending, approved, rejected, withdrawn, revoked].map((app) => allowedActions(app, 'applicant')),
    [['withdraw'], [], [], [], []])
  assert.deepEqual([pending, approved, rejected, withdrawn, revoked].map(statusLabel), ['Pending', 'Approved', 'Rejected', 'Withdrawn', 'Revoked'])
  assert.deepEqual([...APPLICATION_STATUSES], ['Pending', 'Approved', 'Rejected', 'Withdrawn'])
})

test('an open application counts the days it has waited; a decided or withdrawn one does not', () => {
  const pending = applied()
  assert.deepEqual(['2026-12-01', '2026-12-02', '2026-12-08', '2026-11-30'].map((today) => daysWaiting(pending, today)), [0, 1, 7, 0])
  assert.equal(daysWaiting(approve(pending, { group: 'Wholesale' }, MERCHANT, DAY2), '2026-12-08'), null)
  assert.equal(daysWaiting(reject(pending, { reason: 'Not a business we supply', shareReason: false }, MERCHANT, DAY2), '2026-12-08'), null)
  assert.equal(daysWaiting(withdraw(pending, DAY2), '2026-12-08'), null)
})

test('approving gives the customer group, records who and when, and keeps the note for staff', () => {
  const approved = approve(applied(), { group: ' Wholesale ', note: 'Licence checked.' }, MERCHANT, DAY2)
  assert.equal(approved.status, 'Approved')
  assert.equal(approved.customerGroup, 'Wholesale')
  assert.deepEqual(approved.decision, { by: MERCHANT, at: DAY2 })
  assert.deepEqual(approved.internalNotes, [{ text: 'Licence checked.', by: MERCHANT, at: DAY2 }])
  assert.deepEqual(approved.timeline[0], { at: DAY2, actor: 'merchant', by: MERCHANT, text: 'Approved. Customer group: Wholesale' })
  assert.equal(approved.timeline.length, 2)
  // Without a group there is nothing to approve into; approving twice changes nothing.
  const pending = applied()
  assert.equal(approve(pending, { group: ' ' }, MERCHANT, DAY2), pending)
  assert.equal(approve(approved, { group: 'VIP' }, MERCHANT, DAY3), approved)
})

test('a rejection needs a reason, and the applicant reads the reason only when it is shared', () => {
  const pending = applied()
  assert.equal(reject(pending, { reason: '  ', shareReason: true }, MERCHANT, DAY2), pending)
  assert.equal(sharedReason(pending), null)

  const quiet = reject(pending, { reason: 'Could not verify the business', note: ' The tax ID is not on the register. ', shareReason: false }, MERCHANT, DAY2)
  assert.equal(quiet.status, 'Rejected')
  assert.deepEqual(quiet.rejection, { reason: 'Could not verify the business', shared: false })
  assert.equal(sharedReason(quiet), null)
  // The note joins the application's internal notes, for the team only.
  assert.deepEqual(quiet.internalNotes, [{ text: 'The tax ID is not on the register.', by: MERCHANT, at: DAY2 }])
  assert.ok(texts(quiet).every((text) => !text.includes('register')), 'the note stays out of the timeline')
  assert.equal(quiet.timeline[0]!.text, 'Rejected. Reason: Could not verify the business (not shared with the applicant)')

  const open = reject(pending, { reason: 'Outside the area we deliver to', shareReason: true }, MERCHANT, DAY2)
  assert.equal(sharedReason(open), 'Outside the area we deliver to')
  assert.deepEqual(open.internalNotes, [], 'no note, nothing added')
  assert.equal(open.timeline[0]!.text, 'Rejected. Reason: Outside the area we deliver to')
})

test('an application saved while a store could still message the applicant is brought up to date, and nothing else about it changes', () => {
  const now = approve(applied(), { group: 'Wholesale', note: 'Licence checked.' }, MERCHANT, DAY2)
  const messages = { infoRequests: [{ question: 'Which state?', askedBy: MERCHANT, askedAt: DAY2, reply: 'Texas', repliedAt: DAY2 }] }
  const old = (app: TradeApplication, extra: object = {}): SavedApplication => ({
    ...app, ...messages, ...extra,
    timeline: [
      ...app.timeline.slice(0, -1),
      { at: DAY2, actor: 'applicant', by: 'Marcus Reed', text: 'Replied: Texas' },
      { at: DAY2, actor: 'merchant', by: MERCHANT, text: 'Asked for more information: Which state?' },
      { ...app.timeline.at(-1)!, text: 'Applied for a trade account' },
    ],
  })
  // Approved, with a message to the buyer: the group, company, note and history stay.
  const approved = old(now, { approvalMessage: 'Welcome aboard.' })
  assert.ok(isApplicationList(JSON.parse(JSON.stringify([approved]))))
  assert.deepEqual(savedApplication(approved), now)
  // Waiting on an answer: it waits on the merchant again.
  const asked = old(applied(), { status: 'Info requested' })
  assert.ok(isApplicationList([asked]))
  assert.deepEqual(savedApplication(asked), applied())
  // Rejected with a message: the reason, and whether it was shared, stay.
  const rejected = reject(applied(), { reason: 'Incomplete application', shareReason: true }, MERCHANT, DAY2)
  assert.deepEqual(savedApplication(old(rejected, { rejection: { ...rejected.rejection!, message: 'Sorry.' } })), rejected)
  // One saved as it is now reads back the same.
  assert.deepEqual(savedApplication(rejected), rejected)
})

test('the applicant can withdraw while it is open, and not after a decision', () => {
  const withdrawn = withdraw(applied(), DAY2)
  assert.equal(withdrawn.status, 'Withdrawn')
  assert.equal(withdrawn.timeline[0]!.text, 'Withdrew the application')
  const approved = approve(applied(), { group: 'Wholesale' }, MERCHANT, DAY2)
  assert.equal(withdraw(approved, DAY3), approved)
  assert.equal(approve(withdrawn, { group: 'Wholesale' }, MERCHANT, DAY3), withdrawn, 'a withdrawn application is reopened first')
})

test('reopening puts a rejected or withdrawn application back in the queue, with its history', () => {
  const rejected = reject(applied(), { reason: 'Incomplete application', shareReason: true }, MERCHANT, DAY2)
  const reopened = reopen(rejected, MERCHANT, DAY3)
  assert.equal(reopened.status, 'Pending')
  assert.equal(reopened.rejection, undefined)
  assert.equal(reopened.decision, undefined)
  assert.deepEqual(texts(reopened), ['Reopened for review', 'Rejected. Reason: Incomplete application', 'Applied for a business account'])
  assert.equal(reopen(withdraw(applied(), DAY2), MERCHANT, DAY3).status, 'Pending')
  const pending = applied()
  assert.equal(reopen(pending, MERCHANT, DAY2), pending)
  const approved = approve(pending, { group: 'Wholesale' }, MERCHANT, DAY2)
  assert.equal(reopen(approved, MERCHANT, DAY3), approved, 'an approved buyer is revoked, not reopened')
})

test('an application is not reopened while the same email has another in review or a business account on the store', () => {
  const rejected = reject(applied('ta-1'), { reason: 'Incomplete application', shareReason: true }, MERCHANT, DAY2)
  const inReview = applied('ta-2', {}, STORE, DAY2)
  const approved = approve(inReview, { group: 'Wholesale' }, MERCHANT, DAY3)
  assert.equal(standingApplication(rejected, [rejected, inReview]), inReview)
  assert.equal(standingApplication(rejected, [rejected, approved]), approved)
  // Revoked or withdrawn, another email or another store, or the application itself: nothing stands in the way.
  assert.equal(standingApplication(rejected, [rejected, revoke(approved, '', MERCHANT, DAY3)]), undefined)
  assert.equal(standingApplication(rejected, [rejected, withdraw(inReview, DAY3)]), undefined)
  assert.equal(standingApplication(rejected, [rejected, applied('ta-3', { applicant: { ...form().applicant, email: 'ops@example.com' } }, STORE, DAY2)]), undefined)
  assert.equal(standingApplication(rejected, [rejected, applied('ta-4', {}, 'northfold-demo', DAY2)]), undefined)
  assert.equal(standingApplication(rejected, [rejected]), undefined)
})

test('revoking takes trade access back and keeps the application, which can be reopened', () => {
  const approved = approve(applied(), { group: 'Wholesale' }, MERCHANT, DAY2)
  const revoked = revoke(approved, ' Account not used for a business ', MERCHANT, DAY3)
  assert.equal(revoked.status, 'Approved')
  assert.equal(isRevoked(revoked), true)
  assert.deepEqual(revoked.revoked, { by: MERCHANT, at: DAY3, reason: 'Account not used for a business' })
  assert.equal(revoked.customerGroup, 'Wholesale', 'what was granted stays on record')
  assert.deepEqual(texts(revoked).slice(0, 2), ['Trade access revoked. Reason: Account not used for a business', 'Approved. Customer group: Wholesale'])
  assert.equal(revoke(revoked, '', MERCHANT, DAY3), revoked)
  assert.equal(revoke(applied(), '', MERCHANT, DAY2).revoked, undefined, 'only an approved buyer has access to take back')

  const reopened = reopen(revoked, MERCHANT, DAY3)
  assert.deepEqual([reopened.status, reopened.revoked, reopened.customerGroup], ['Pending', undefined, undefined])
  assert.equal(reopened.timeline.length, 4)
})

test('assigning names a reviewer while it is open; a note is for staff at any time', () => {
  const assigned = assign(applied(), ' Maja Lindqvist ', 'Sarah Connor', DAY2)
  assert.equal(assigned.reviewer, 'Maja Lindqvist')
  assert.deepEqual(assigned.timeline[0], { at: DAY2, actor: 'merchant', by: 'Sarah Connor', text: 'Assigned to Maja Lindqvist' })
  assert.equal(assign(assigned, 'Maja Lindqvist', MERCHANT, DAY3), assigned)
  const unassigned = assign(assigned, '', MERCHANT, DAY3)
  assert.equal('reviewer' in unassigned, false)
  assert.equal(unassigned.timeline[0]!.text, 'Unassigned')
  const approved = approve(assigned, { group: 'Wholesale' }, MERCHANT, DAY3)
  assert.equal(assign(approved, 'Someone else', MERCHANT, DAY3), approved)

  const noted = addNote(approved, ' Called the clinic. ', MERCHANT, DAY3)
  assert.deepEqual(noted.internalNotes, [{ text: 'Called the clinic.', by: MERCHANT, at: DAY3 }])
  assert.equal(noted.timeline[0]!.text, 'Added an internal note')
  assert.equal(addNote(approved, ' ', MERCHANT, DAY3), approved)
})

// ── Who is a trade buyer ─────────────────────────────────────────────────────

test('a trade buyer is the approved application for that store and email, whatever the capitals', () => {
  const pending = applied('ta-1')
  const approved = approve(applied('ta-2', { applicant: { ...form().applicant, email: 'Hannah.Whitfield@Example.com' } }), { group: 'Wholesale' }, MERCHANT, DAY2)
  const elsewhere = approve(applied('ta-3', {}, 'northfold-demo'), { group: 'Wholesale' }, MERCHANT, DAY2)
  const apps = [pending, approved, elsewhere]
  assert.equal(tradeBuyer(apps, STORE, ' hannah.whitfield@example.COM')?.id, 'ta-2')
  assert.equal(tradeBuyer(apps, STORE, 'marcus.reed@example.com'), undefined, 'a pending applicant is not a buyer yet')
  assert.equal(tradeBuyer(apps, 'northfold-demo', 'marcus.reed@example.com')?.id, 'ta-3')
  assert.equal(tradeBuyer(apps, 'northfold-demo', 'hannah.whitfield@example.com'), undefined, 'approved on another store')
  assert.equal(tradeBuyer(apps, STORE, null), undefined)
  assert.equal(tradeBuyer(apps, STORE, '  '), undefined)
})

test('a revoked buyer is not a trade buyer', () => {
  const approved = approve(applied(), { group: 'Wholesale' }, MERCHANT, DAY2)
  assert.equal(tradeBuyer([approved], STORE, 'marcus.reed@example.com')?.id, 'ta-1')
  assert.equal(tradeBuyer([revoke(approved, '', MERCHANT, DAY3)], STORE, 'marcus.reed@example.com'), undefined)
})

test('one email\'s applications on a store come newest first', () => {
  const first = withdraw(applied('ta-1', {}, STORE, DAY1), DAY2)
  const second = applied('ta-2', {}, STORE, DAY3)
  const other = applied('ta-3', { applicant: { ...form().applicant, email: 'priya.nair@example.com' } })
  assert.deepEqual(applicationsOf([first, other, second], STORE, 'MARCUS.REED@example.com').map((app) => app.id), ['ta-2', 'ta-1'])
  assert.deepEqual(applicationsOf([first, other, second], STORE, undefined), [])
})

// ── Applying again ───────────────────────────────────────────────────────────

test('a second open application for the same email and store is refused', () => {
  const pending = applied('ta-1', { applicant: { ...form().applicant, email: 'Marcus.Reed@example.com' } })
  assert.equal(applyProblem([pending], SETTINGS, STORE, 'marcus.reed@example.com', '2026-12-05'), 'This email address already has an application in review.')
  // Another email, or the same email on another store, may apply.
  assert.equal(applyProblem([pending], SETTINGS, STORE, 'priya.nair@example.com', '2026-12-05'), null)
  assert.equal(applyProblem([pending], SETTINGS, 'northfold-demo', 'marcus.reed@example.com', '2026-12-05'), null)
})

test('an approved buyer has nothing to apply for, and a store with business accounts off takes no applications', () => {
  const approved = approve(applied(), { group: 'Wholesale' }, MERCHANT, DAY2)
  assert.equal(applyProblem([approved], SETTINGS, STORE, 'marcus.reed@example.com', '2026-12-05'), 'This email address already has a business account.')
  assert.equal(applyProblem([], DEFAULT_TRADE_SETTINGS, STORE, 'marcus.reed@example.com', '2026-12-05'), 'This store isn’t taking business account applications.')
})

test('the re-apply policy decides when someone turned down may apply again', () => {
  const rejected = reject(applied(), { reason: 'Incomplete application', shareReason: true }, MERCHANT, DAY2)
  const policy = (when: TradeSettings['reapply']['when'], days = 30) => ({ enabled: true, reapply: { when, days } })

  // Straight away.
  assert.equal(reapplyFrom(rejected, policy('now')), '2026-12-02')
  assert.equal(canReapply(rejected, policy('now'), '2026-12-02'), true)
  assert.equal(applyProblem([rejected], policy('now'), STORE, 'marcus.reed@example.com', '2026-12-02'), null)

  // After 30 days, counted from the decision: the 31st day is the first.
  assert.equal(reapplyFrom(rejected, policy('after-days')), '2027-01-01')
  assert.equal(canReapply(rejected, policy('after-days'), '2026-12-31'), false)
  assert.equal(canReapply(rejected, policy('after-days'), '2027-01-01'), true)
  assert.equal(applyProblem([rejected], policy('after-days'), STORE, 'marcus.reed@example.com', '2026-12-31'), 'You can apply again from Jan 1, 2027.')
  assert.equal(applyProblem([rejected], policy('after-days'), STORE, 'marcus.reed@example.com', '2027-01-01'), null)

  // Only when staff reopen it.
  assert.equal(reapplyFrom(rejected, policy('staff')), null)
  assert.equal(canReapply(rejected, policy('staff'), '2030-01-01'), false)
  assert.equal(applyProblem([rejected], policy('staff'), STORE, 'marcus.reed@example.com', '2030-01-01'), 'Your last application was closed. Contact the store to have it looked at again.')
})

for (const there of PLACES) {
  test(`${there.place}: an application sent now came in today, and one turned down now may be sent again today`, (t) => {
    beIn(t, there)
    const pending = applied('ta-1', {}, STORE, there.at)
    assert.equal(daysWaiting(pending, there.today), 0)
    const rejected = reject(pending, { reason: 'Incomplete application', shareReason: true }, MERCHANT, there.at)
    const atOnce = { enabled: true, reapply: { when: 'now' as const, days: 0 } }
    assert.equal(reapplyFrom(rejected, atOnce), there.today)
    assert.equal(applyProblem([rejected], atOnce, STORE, 'marcus.reed@example.com', there.today), null)
  })
}

test('whoever withdrew may apply again at once; a revoked buyer waits like a rejected one; an open or approved one has no need', () => {
  const pending = applied()
  const withdrawn = withdraw(pending, DAY2)
  assert.equal(canReapply(withdrawn, { reapply: { when: 'staff', days: 0 } }, '2026-12-02'), true)
  assert.equal(applyProblem([withdrawn], { enabled: true, reapply: { when: 'staff', days: 0 } }, STORE, 'marcus.reed@example.com', '2026-12-02'), null)

  const approved = approve(pending, { group: 'Wholesale' }, MERCHANT, DAY2)
  const revoked = revoke(approved, '', MERCHANT, DAY3)
  assert.equal(reapplyFrom(revoked, SETTINGS), '2027-01-02')
  assert.equal(canReapply(revoked, SETTINGS, '2027-01-01'), false)
  assert.equal(canReapply(revoked, SETTINGS, '2027-01-02'), true)
  assert.equal(canReapply(pending, SETTINGS, '2030-01-01'), false)
  assert.equal(canReapply(approved, SETTINGS, '2030-01-01'), false)

  // The latest application decides: rejected long ago, then applied again and still waiting.
  const old = reject(applied('ta-0', {}, STORE, '2026-01-05T10:00:00.000Z'), { reason: 'Incomplete application', shareReason: true }, MERCHANT, '2026-01-06T10:00:00.000Z')
  assert.equal(applyProblem([old], SETTINGS, STORE, 'marcus.reed@example.com', '2026-12-05'), null)
  assert.equal(applyProblem([old, applied('ta-9')], SETTINGS, STORE, 'marcus.reed@example.com', '2026-12-05'), 'This email address already has an application in review.')
})

// ── For the reviewer ─────────────────────────────────────────────────────────

test('duplicate hints name the store\'s other applications with the same email, tax ID or business name', () => {
  const app = applied('ta-1')
  const sameEmail = applied('ta-2', { applicant: { ...form().applicant, email: 'MARCUS.REED@example.com' }, business: { ...form().business, legalName: 'Another Gym LLC', tradingName: '', taxId: '' } }, STORE, DAY2)
  const sameTaxId = applied('ta-3', { applicant: { ...form().applicant, email: 'someone@example.com' }, business: { ...form().business, legalName: 'Reed Holdings', tradingName: '', taxId: '74 5550142' } }, STORE, DAY3)
  const sameName = applied('ta-4', { applicant: { ...form().applicant, email: 'front.desk@example.com' }, business: { ...form().business, legalName: 'riverbend strength', tradingName: '', taxId: '' } })
  const unrelated = applied('ta-5', { applicant: { ...form().applicant, email: 'priya.nair@example.com' }, business: { ...form().business, legalName: 'Harlow Family Pharmacy Inc.', tradingName: 'Harlow Pharmacy', taxId: '04-5550178' } })
  const otherStore = applied('ta-6', {}, 'northfold-demo')
  const hints = duplicateHints(app, [app, sameEmail, sameTaxId, sameName, unrelated, otherStore])
  assert.deepEqual(hints.map((hint) => [hint.application.id, hint.matches]), [
    ['ta-3', ['taxId']],
    ['ta-2', ['email']],
    ['ta-4', ['businessName']],
  ])
  // Everything at once, and nothing when the fields are empty on both sides.
  assert.deepEqual(duplicateHints(app, [applied('ta-7')])[0]!.matches, ['email', 'taxId', 'businessName'])
  const blank = applied('ta-8', { applicant: { ...form().applicant, email: 'a@example.com' }, business: { ...form().business, legalName: 'A', tradingName: '', taxId: '' } })
  const blank2 = applied('ta-9', { applicant: { ...form().applicant, email: 'b@example.com' }, business: { ...form().business, legalName: 'B', tradingName: '', taxId: '' } })
  assert.deepEqual(duplicateHints(blank, [blank2]), [])
})
