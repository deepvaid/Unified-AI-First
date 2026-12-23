import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  bookedCollections, campaignCounts, campaignProblems, campaignStatus, dayLabel, duplicateCampaign, isExpired,
  rangeLabel, ruleCoverage, ruleFitsCampaign, ruleSpan, ruleStatus, runsLabel, sortCampaigns, spanLabel, timeZoneLabel,
} from '../../src/merchandising/campaigns.ts'
import type { Campaign, CampaignRule } from '../../src/merchandising/campaigns.ts'

const TODAY = '2026-12-17'
/** A moment of that day, as the rules compare it. */
const NOW = `${TODAY}T15:00`
const rule = (over: Partial<CampaignRule> = {}): CampaignRule =>
  ({ id: 'r1', kind: 'pinning', name: 'Scooters', collectionIds: ['scooters'], start: '2026-12-01', end: '2026-12-26', active: true, ...over })
const campaign = (over: Partial<Campaign> = {}): Campaign =>
  ({ id: 'c1', name: 'Holiday Campaign', enabled: true, start: '2026-12-01', end: '2026-12-26', rules: [rule()], ...over })

describe('where a campaign stands', () => {
  it('is Live inside its dates, switched on, with a rule', () => {
    assert.equal(campaignStatus(campaign(), NOW), 'Live')
    assert.equal(campaignStatus(campaign({ start: TODAY, end: TODAY }), NOW), 'Live')
  })
  it('is Scheduled before its start', () => {
    assert.equal(campaignStatus(campaign({ start: '2026-12-20', end: '2027-01-05', rules: [rule({ start: '2026-12-20', end: '2027-01-05' })] }), NOW), 'Scheduled')
  })
  it('is a Draft with no rules, switched on or not', () => {
    assert.equal(campaignStatus(campaign({ rules: [] }), NOW), 'Draft')
    assert.equal(campaignStatus(campaign({ rules: [], enabled: false }), NOW), 'Draft')
  })
  it('is Disabled when switched off with rules', () => {
    assert.equal(campaignStatus(campaign({ enabled: false }), NOW), 'Disabled')
  })
  it('is Expired the day after its end, whatever else is true', () => {
    assert.equal(campaignStatus(campaign({ end: '2026-12-16' }), NOW), 'Expired')
    assert.equal(campaignStatus(campaign({ end: '2026-12-16', rules: [] }), NOW), 'Expired')
    assert.equal(isExpired(campaign({ end: '2026-12-16' }), NOW), true)
    assert.equal(isExpired(campaign({ end: TODAY }), NOW), false)
  })
  it('gives a rule its own status from its own dates', () => {
    assert.equal(ruleStatus(rule({ end: '2026-12-12' }), campaign(), NOW), 'Expired')
    assert.equal(ruleStatus(rule(), campaign(), NOW), 'Live')
    assert.equal(ruleStatus(rule({ start: '2026-12-20' }), campaign(), NOW), 'Scheduled')
  })
})

describe('the times a campaign starts and ends at', () => {
  const evening = campaign({ start: TODAY, end: '2026-12-23', startTime: '23:30', endTime: '23:45', rules: [rule({ start: TODAY, end: '2026-12-23' })] })
  it('is Scheduled until its start time, Live from it, and Expired from its end time', () => {
    assert.equal(campaignStatus(evening, NOW), 'Scheduled')
    assert.equal(campaignStatus(evening, `${TODAY}T23:29`), 'Scheduled')
    assert.equal(campaignStatus(evening, `${TODAY}T23:30`), 'Live')
    assert.equal(campaignStatus(evening, '2026-12-23T23:44'), 'Live')
    assert.equal(campaignStatus(evening, '2026-12-23T23:45'), 'Expired')
    const morning = campaign({ end: TODAY, endTime: '09:00' })
    assert.equal(campaignStatus(morning, NOW), 'Expired')
    assert.equal(isExpired(morning, NOW), true)
  })
  it('gives its rules the same start and end: a rule never runs outside its campaign', () => {
    // A rule saved without times runs for the campaign's own on the days they share.
    assert.deepEqual(ruleSpan(evening.rules[0]!, evening), { start: TODAY, end: '2026-12-23', startTime: '23:30', endTime: '23:45' })
    assert.equal(ruleStatus(evening.rules[0]!, evening, NOW), 'Scheduled')
    assert.equal(ruleStatus(evening.rules[0]!, evening, `${TODAY}T23:30`), 'Live')
    // On another day it is all day.
    assert.deepEqual(ruleSpan(rule({ start: '2026-12-19', end: '2026-12-20' }), evening), { start: '2026-12-19', end: '2026-12-20', startTime: undefined, endTime: undefined })
  })
  it('refuses a rule that starts before the campaign does on its first day', () => {
    assert.equal(ruleFitsCampaign({ start: TODAY, end: '2026-12-20', startTime: '00:00', endTime: '23:59' }, evening), false)
    assert.equal(ruleFitsCampaign({ start: TODAY, end: '2026-12-20', startTime: '23:30', endTime: '23:59' }, evening), true)
    assert.equal(ruleFitsCampaign({ start: TODAY, end: '2026-12-23' }, evening), true, 'one saved without times follows the campaign')
    assert.equal(ruleFitsCampaign({ start: TODAY, end: TODAY, startTime: '23:50', endTime: '23:40' }, evening), false)
  })
  it('names the times when a campaign no longer covers its rules', () => {
    const rules = [rule({ start: '2026-12-01', end: '2026-12-20', startTime: '08:00', endTime: '18:00' })]
    assert.deepEqual(campaignProblems({ name: 'x', start: '2026-12-01', end: '2026-12-20', startTime: '08:00', endTime: '18:00' }, rules, TODAY), {})
    assert.equal(campaignProblems({ name: 'x', start: '2026-12-01', end: '2026-12-20', startTime: '09:00', endTime: '18:00' }, rules, TODAY).dates,
      'Campaign must at least cover the dates of existing rules (Dec 1, 2026, 08:00 - Dec 20, 2026, 18:00).')
  })
  it('asks for an end time after the start time on one day', () => {
    assert.equal(campaignProblems({ name: 'x', start: '2026-12-20', end: '2026-12-20', startTime: '18:00', endTime: '09:00' }, [], TODAY).dates, 'End time must be after the start time')
  })
  it('shows the times beside the dates, unless it runs all day', () => {
    assert.equal(spanLabel(evening), 'Dec 17, 2026, 23:30 - Dec 23, 2026, 23:45')
    assert.equal(spanLabel({ start: TODAY, end: TODAY, startTime: '00:00', endTime: '23:59' }), 'Dec 17, 2026 - Dec 17, 2026')
  })
})

describe('the rules of a switched-off campaign', () => {
  it('are Disabled while they would run or wait, and Expired once over', () => {
    const off = campaign({ enabled: false })
    assert.equal(ruleStatus(rule(), off, NOW), 'Disabled')
    assert.equal(ruleStatus(rule({ start: '2026-12-20' }), off, NOW), 'Disabled')
    assert.equal(ruleStatus(rule({ end: '2026-12-12' }), off, NOW), 'Expired')
  })
})

describe('saving a campaign', () => {
  const ok = { name: 'Holiday Campaign', start: '2026-12-01', end: '2026-12-26' }
  it('takes a name and dates that end after today', () => {
    assert.deepEqual(campaignProblems(ok, [], TODAY), {})
  })
  it('asks for a name, and keeps it to 255 characters', () => {
    assert.equal(campaignProblems({ ...ok, name: '  ' }, [], TODAY).name, 'Campaign name is required')
    assert.equal(campaignProblems({ ...ok, name: 'x'.repeat(256) }, [], TODAY).name, 'Campaign name must be 255 characters or fewer')
    assert.equal(campaignProblems({ ...ok, name: 'x'.repeat(255) }, [], TODAY).name, undefined)
  })
  it('asks for both dates, in order, ending in the future', () => {
    assert.equal(campaignProblems({ ...ok, end: '' }, [], TODAY).dates, 'A date range is required')
    assert.equal(campaignProblems({ ...ok, start: '2026-12-27' }, [], TODAY).dates, 'End date must be on or after the start date')
    assert.equal(campaignProblems({ ...ok, end: TODAY }, [], TODAY).dates, 'End date can’t be in the past or today. Please select a future date.')
  })
  it('must still cover the dates of its rules', () => {
    const rules = [rule({ start: '2026-12-01', end: '2026-12-12' }), rule({ id: 'r2', start: '2026-12-10', end: '2026-12-24' })]
    assert.deepEqual(ruleCoverage(rules), { start: '2026-12-01', end: '2026-12-24' })
    assert.equal(ruleCoverage([]), null)
    assert.equal(campaignProblems({ ...ok, end: '2026-12-20' }, rules, TODAY).dates, 'Campaign must at least cover the dates of existing rules (Dec 1, 2026 - Dec 24, 2026).')
    assert.deepEqual(campaignProblems({ ...ok, end: '2026-12-24' }, rules, TODAY), {})
  })
})

describe('a rule inside a campaign', () => {
  it('runs within the campaign dates', () => {
    assert.equal(ruleFitsCampaign({ start: '2026-12-05', end: '2026-12-10' }, campaign()), true)
    assert.equal(ruleFitsCampaign({ start: '2026-11-30', end: '2026-12-10' }, campaign()), false)
    assert.equal(ruleFitsCampaign({ start: '2026-12-05', end: '2026-12-27' }, campaign()), false)
    assert.equal(ruleFitsCampaign({ start: '2026-12-10', end: '2026-12-05' }, campaign()), false)
    assert.equal(ruleFitsCampaign({ start: '', end: '' }, campaign()), false)
  })
  it('cannot take a collection another rule of its kind holds on the same days', () => {
    const held = campaign({ rules: [
      rule({ id: 'r1', collectionIds: ['scooters'], start: '2026-12-01', end: '2026-12-12' }),
      rule({ id: 'r2', collectionIds: ['helmets'], start: '2026-12-20', end: '2026-12-26' }),
      rule({ id: 'r3', kind: 'merchandising', collectionIds: ['lights'], start: '2026-12-01', end: '2026-12-26' }),
    ] })
    assert.deepEqual(bookedCollections(held, 'pinning', '2026-12-10', '2026-12-15'), ['scooters'])
    assert.deepEqual(bookedCollections(held, 'pinning', '2026-12-13', '2026-12-19'), [])
    assert.deepEqual(bookedCollections(held, 'pinning', '2026-12-01', '2026-12-26').sort(), ['helmets', 'scooters'])
    assert.deepEqual(bookedCollections(held, 'pinning', '2026-12-10', '2026-12-15', 'r1'), [])
    assert.deepEqual(bookedCollections(held, 'merchandising', '2026-12-10', '2026-12-15'), ['lights'])
  })
})

describe('the list', () => {
  const list = [
    campaign({ id: 'a', name: 'Summer Sale', start: '2026-06-14', end: '2026-06-28' }),
    campaign({ id: 'b', name: 'test', rules: [], start: '2026-12-15', end: '2027-01-01' }),
    campaign({ id: 'c', name: 'Holiday Campaign' }),
    campaign({ id: 'd', name: 'New Year', start: '2026-12-28', end: '2027-01-10', rules: [rule({ start: '2026-12-28', end: '2027-01-10' })] }),
    campaign({ id: 'e', name: 'Paused', enabled: false }),
  ]
  it('counts the Overview tiles, a switched-off campaign with the drafts', () => {
    assert.deepEqual(campaignCounts(list, NOW), { total: 5, live: 1, scheduled: 1, draft: 2, expired: 1 })
  })
  it('lists what runs first and what ended last', () => {
    assert.deepEqual(sortCampaigns(list, NOW).map((c) => c.id), ['c', 'd', 'b', 'e', 'a'])
    assert.equal(list[0]!.id, 'a', 'the list given is left as it was')
  })
  it('duplicates to a switched-off copy with its own rule ids and an unused name', () => {
    const copy = duplicateCampaign(list[2]!, 'x', ['Holiday Campaign'])
    assert.equal(copy.name, 'Copy of Holiday Campaign')
    assert.equal(copy.enabled, false)
    assert.deepEqual(copy.rules.map((r) => r.id), ['x-rule-1'])
    assert.notEqual(copy.rules[0]!.collectionIds, list[2]!.rules[0]!.collectionIds)
    assert.equal(duplicateCampaign(list[2]!, 'y', ['Copy of Holiday Campaign', 'Copy of Holiday Campaign (2)']).name, 'Copy of Holiday Campaign (3)')
  })
  it('writes days the way the UI does', () => {
    assert.equal(dayLabel('2026-12-01'), 'Dec 1, 2026')
    assert.equal(rangeLabel('2026-12-01', '2026-12-26'), 'Dec 1, 2026 - Dec 26, 2026')
  })
  it('writes the moments a span runs between, all day unless it has times', () => {
    assert.equal(runsLabel({ start: '2026-12-01', end: '2026-12-26' }), 'Dec 1, 2026, 00:00 – Dec 26, 2026, 23:59')
    assert.equal(runsLabel({ start: '2026-12-01', end: '2026-12-26', startTime: '10:30', endTime: '10:29' }), 'Dec 1, 2026, 10:30 – Dec 26, 2026, 10:29')
  })
  it('names the time zone with its offset from UTC', () => {
    assert.equal(timeZoneLabel('Asia/Calcutta', -330), 'Asia/Calcutta, UTC+05:30')
    assert.equal(timeZoneLabel('America/New_York', 300), 'America/New_York, UTC-05:00')
    assert.equal(timeZoneLabel('UTC', 0), 'UTC, UTC+00:00')
  })
})
