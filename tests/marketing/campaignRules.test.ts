import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  abCampaignGaps, audienceReach, audienceSummary, contentDeletionNote, emailCampaignGaps, firstToSend, hasResults, isEditable, isPastSend, reachText, sendProgress, smsCampaignGaps, stillThere,
  type AudienceSource,
} from '../../src/marketing/campaignRules.ts'
import type { CampaignDraftInput } from '../../src/stores/useCampaigns.ts'

const NOW = new Date(2026, 11, 22, 10, 30)
const vip: AudienceSource = { kind: 'segment', id: 5, name: 'VIP Members', count: 312 }
const master: AudienceSource = { kind: 'list', id: 1, name: 'Master Subscriber List', count: 45_231 }
const empty: AudienceSource = { kind: 'segment', id: 9, name: 'Nobody', count: 0 }

const campaign = (over: Partial<CampaignDraftInput> = {}): CampaignDraftInput => ({
  kind: 'email', name: 'Winter sale', subject: '20% off', preheader: '', tag: '', audienceSummary: 'VIP Members',
  audienceListIds: [], audienceSegmentIds: [5], audienceTableIds: [], brand: 'Maropost', senderName: 'Maropost Store',
  senderEmail: 'hello@example.com', replyTo: 'support@example.com', language: 'English (US)', address: '100 King St',
  suppressListIds: [], suppressJourneyIds: [], suppressSegmentIds: [], suppressSecureListIds: [], contentId: 4,
  showPreviewLink: false, dynamicPreview: false, spamCheckResult: null, scheduleType: 'now', scheduleMethod: 'send_now',
  scheduleDate: null, scheduleTime: null, timezone: 'America/New_York',
  optimizations: { sto: false, tzo: false, cto: false, preSend: false }, ...over,
})
const steps = (gaps: { step: number }[]) => gaps.map((g) => g.step)
const reach = audienceReach([vip], [])

test('suppressed contacts are left out of the count; an overlap that can’t be known reads “up to”', () => {
  assert.deepEqual(audienceReach([vip], []), { contacts: 312, upTo: false, sources: 1 })
  assert.deepEqual(audienceReach([vip], [vip]), { contacts: 0, upTo: false, sources: 0 })
  // A list and a segment with the same number are two sources.
  assert.equal(audienceReach([vip], [{ ...vip, kind: 'list', count: 0 }]).contacts, 312)
  assert.deepEqual(audienceReach([vip], [master]), { contacts: 312, upTo: true, sources: 1 })
  assert.deepEqual(audienceReach([vip, master], [vip]), { contacts: 45_231, upTo: true, sources: 1 })
  assert.equal(audienceReach([vip, master], []).upTo, true)
  assert.equal(audienceReach([vip, empty], [empty]).upTo, false)
  assert.equal(reachText({ contacts: 45_231, upTo: true }), 'up to 45,231 contacts')
  assert.equal(reachText({ contacts: 1, upTo: false }), '1 contact')
})

test('the audience in one cell', () => {
  assert.equal(audienceSummary([]), '')
  assert.equal(audienceSummary(['VIP Members', 'Repeat Buyers']), 'VIP Members, Repeat Buyers')
  assert.equal(audienceSummary(['A', 'B', 'C']), 'A +2 more')
})

test('a list that was deleted reads as not chosen when a draft is opened', () => {
  assert.deepEqual(stillThere([1, 2, 3], [{ value: 3 }, { value: 1 }, { value: 4 }]), [1, 3])
  assert.deepEqual(stillThere([1], []), [])
})

test('a complete campaign has no gaps', () => {
  assert.deepEqual(emailCampaignGaps(campaign(), reach, NOW), [])
})

test('a campaign with no audience and no content can’t go out, whichever step it is on', () => {
  const none = audienceReach([], [])
  assert.deepEqual(steps(emailCampaignGaps(campaign({ audienceSegmentIds: [], contentId: null }), none, NOW)), [2, 3])
  assert.deepEqual(steps(emailCampaignGaps(campaign({ suppressSegmentIds: [5] }), audienceReach([vip], [vip]), NOW)), [2])
  assert.deepEqual(steps(emailCampaignGaps(campaign({ name: ' ', subject: '' }), reach, NOW)), [1, 1])
  assert.deepEqual(steps(emailCampaignGaps(campaign({ scheduleMethod: undefined }), reach, NOW)), [4])
})

test('a date and time already passed are refused for every dated method', () => {
  for (const scheduleMethod of ['priority', 'tzo', 'sto', 'cto'] as const) {
    const at = (scheduleDate: string | null, scheduleTime: string | null) =>
      steps(emailCampaignGaps(campaign({ scheduleMethod, scheduleDate, scheduleTime }), reach, NOW))
    assert.deepEqual(at('2020-01-01', '09:00'), [4])
    assert.deepEqual(at('2026-12-22', '10:30'), [4])
    assert.deepEqual(at('2026-12-22', '10:31'), [])
    assert.deepEqual(at(null, '09:00'), [4])
    assert.deepEqual(at('2026-12-24', null), [4])
  }
  assert.equal(isPastSend('2026-12-21', '23:59', NOW), true)
})

test('a recurring campaign needs a time, and weekdays when it runs on them', () => {
  const recurring = (over: object) => steps(emailCampaignGaps(
    campaign({ scheduleMethod: 'recurring', recurring: { mode: 'day-of-week', days: ['Mon'], interval: 'Day', time: '09:00', ...over } }), reach, NOW))
  assert.deepEqual(recurring({}), [])
  assert.deepEqual(recurring({ days: [] }), [4])
  assert.deepEqual(recurring({ days: [], mode: 'repeat-every' }), [])
  assert.deepEqual(recurring({ time: '' }), [4])
})

test('an A/B campaign: every group complete, and its dates ahead when it is scheduled', () => {
  const group = (id: number, date: string) => ({ id, name: `Group ${id}`, contentId: 4, subject: 'S', preheader: '', fromName: 'Us', sizePercent: 20, date, time: '09:00' })
  const ab = (over: Partial<CampaignDraftInput>) => campaign({
    kind: 'ab_email', winningCriteria: 'open_rate', splitGroups: [group(1, '2027-01-04'), group(2, '2027-01-05')], scheduleMethod: 'tzo', ...over,
  })
  assert.deepEqual(abCampaignGaps(ab({}), reach, NOW), [])
  assert.deepEqual(abCampaignGaps(ab({ address: ' ' }), reach, NOW), [{ step: 1, message: 'Add a postal address.' }])
  const late = { splitGroups: [group(1, '2027-01-04'), group(2, '2020-01-05')] }
  assert.deepEqual(abCampaignGaps(ab(late), reach, NOW).map((g) => g.message), ['Group 2: that date and time have already passed. Pick a later one.'])
  assert.deepEqual(abCampaignGaps(ab({ ...late, scheduleMethod: 'send_now' }), reach, NOW), [])
  assert.deepEqual(steps(abCampaignGaps(ab({ audienceSegmentIds: [], splitGroups: [group(1, '2027-01-04')] }), audienceReach([], []), NOW)), [1, 2])
})

test('an SMS campaign: a message, the opt-out, an audience and a time that is ahead', () => {
  const sms = { name: 'Sale', message: 'Hi', audience: 'SMS Opted-In', optOutConfirmed: true, scheduleType: 'now' as const, scheduleDate: null, scheduleTime: '09:00' }
  assert.deepEqual(smsCampaignGaps(sms, NOW), [])
  assert.deepEqual(steps(smsCampaignGaps({ ...sms, message: '', optOutConfirmed: false }, NOW)), [1, 2])
  assert.deepEqual(steps(smsCampaignGaps({ ...sms, scheduleType: 'scheduled', scheduleDate: '2020-01-01' }, NOW)), [2])
  assert.deepEqual(steps(smsCampaignGaps({ ...sms, scheduleType: 'scheduled' }, NOW)), [2])
  assert.deepEqual(smsCampaignGaps({ ...sms, scheduleType: 'scheduled', scheduleDate: '2026-12-24' }, NOW), [])
})

test('only a campaign that has not started can be edited', () => {
  assert.deepEqual(['Draft', 'Scheduled', 'Recurring', 'Sending', 'Sent'].filter(isEditable), ['Draft', 'Scheduled', 'Recurring'])
})

test('a campaign made here moves from Scheduled to Sending to Sent by its date', () => {
  const at = (hours: number, minutes: number) => new Date(2026, 11, 24, hours, minutes)
  const schedule = { date: '2026-12-24', time: '09:00' }
  const start = at(9, 0).toISOString()
  assert.equal(sendProgress({ status: 'Scheduled' }, schedule, at(8, 59)), null)
  assert.deepEqual(sendProgress({ status: 'Scheduled' }, schedule, at(9, 0)), { status: 'Sending', sentAt: start })
  assert.equal(sendProgress({ status: 'Sending', sentAt: start }, schedule, at(9, 2)), null)
  assert.deepEqual(sendProgress({ status: 'Sending', sentAt: start }, schedule, at(9, 3)), { status: 'Sent', sentAt: start })
  // Opened again days later: straight to Sent.
  assert.deepEqual(sendProgress({ status: 'Scheduled' }, schedule, new Date(2026, 11, 28)), { status: 'Sent', sentAt: start })
  // Saved as Sending before the time was kept.
  assert.deepEqual(sendProgress({ status: 'Sending' }, { date: null, time: null }, at(9, 0)), { status: 'Sent' })
  // No date to go by, or nothing to do.
  assert.equal(sendProgress({ status: 'Scheduled' }, { date: null, time: null }, at(9, 0)), null)
  for (const status of ['Draft', 'Recurring', 'Sent']) assert.equal(sendProgress({ status }, schedule, at(23, 0)), null)
})

test('split groups go out one by one: from the first group’s own time, and Sent only after the last', () => {
  const groups = [{ date: '2026-12-26', time: '09:00' }, { date: '2026-12-24', time: '23:30' }]
  assert.equal(firstToSend(groups), groups[1])
  assert.equal(firstToSend([{ date: '2026-12-24', time: '12:00' }, { date: '2026-12-24', time: '08:00' }])!.time, '08:00')
  assert.equal(firstToSend([{ date: '', time: '09:00' }]), undefined)

  // As the wizard used to save it: the first date with another group's time.
  const schedule = { date: '2026-12-24', time: '09:00', groups }
  const start = new Date(2026, 11, 24, 23, 30).toISOString()
  assert.equal(sendProgress({ status: 'Scheduled' }, schedule, new Date(2026, 11, 24, 23, 29)), null)
  assert.deepEqual(sendProgress({ status: 'Scheduled' }, schedule, new Date(2026, 11, 24, 23, 40)), { status: 'Sending', sentAt: start })
  assert.equal(sendProgress({ status: 'Sending', sentAt: start }, schedule, new Date(2026, 11, 26, 8, 59)), null)
  assert.equal(sendProgress({ status: 'Sending', sentAt: start }, schedule, new Date(2026, 11, 26, 9, 2)), null)
  assert.deepEqual(sendProgress({ status: 'Sending', sentAt: start }, schedule, new Date(2026, 11, 26, 9, 3)), { status: 'Sent', sentAt: start })
})

test('a campaign has figures only once something was delivered', () => {
  assert.equal(hasResults({ status: 'Sent', metrics: { sent: 0 } }), false)
  assert.equal(hasResults({ status: 'Sent', metrics: { sent: 312 } }), true)
  assert.equal(hasResults({ status: 'Sending', metrics: { sent: 312 } }), false)
})

test('deleting content names the scheduled campaigns it stops', () => {
  assert.deepEqual(contentDeletionNote([]), [])
  assert.match(contentDeletionNote(['Winter sale'])[0]!, /^“Winter sale” is scheduled .* It becomes a draft/)
  assert.match(contentDeletionNote(['A', 'B', 'C'])[0]!, /^3 campaigns are scheduled .*: A \+2 more\. They become drafts/)
})
