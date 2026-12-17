import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  bookedCollections, campaignCounts, campaignProblems, campaignStatus, dayLabel, duplicateCampaign, isExpired,
  rangeLabel, ruleCoverage, ruleFitsCampaign, ruleStatus, runsLabel, sortCampaigns, timeZoneLabel,
} from '../../src/merchandising/campaigns.ts'
import type { Campaign, CampaignRule } from '../../src/merchandising/campaigns.ts'

const TODAY = '2026-12-17'
const rule = (over: Partial<CampaignRule> = {}): CampaignRule =>
  ({ id: 'r1', kind: 'pinning', name: 'Scooters', collectionIds: ['scooters'], start: '2026-12-01', end: '2026-12-26', active: true, ...over })
const campaign = (over: Partial<Campaign> = {}): Campaign =>
  ({ id: 'c1', name: 'Holiday Campaign', enabled: true, start: '2026-12-01', end: '2026-12-26', rules: [rule()], ...over })

describe('where a campaign stands', () => {
  it('is Live inside its dates, switched on, with a rule', () => {
    assert.equal(campaignStatus(campaign(), TODAY), 'Live')
    assert.equal(campaignStatus(campaign({ start: TODAY, end: TODAY }), TODAY), 'Live')
  })
  it('is Scheduled before its start', () => {
    assert.equal(campaignStatus(campaign({ start: '2026-12-20', end: '2027-01-05', rules: [rule({ start: '2026-12-20', end: '2027-01-05' })] }), TODAY), 'Scheduled')
  })
  it('is a Draft with no rules, switched on or not', () => {
    assert.equal(campaignStatus(campaign({ rules: [] }), TODAY), 'Draft')
    assert.equal(campaignStatus(campaign({ rules: [], enabled: false }), TODAY), 'Draft')
  })
  it('is Disabled when switched off with rules', () => {
    assert.equal(campaignStatus(campaign({ enabled: false }), TODAY), 'Disabled')
  })
  it('is Expired the day after its end, whatever else is true', () => {
    assert.equal(campaignStatus(campaign({ end: '2026-12-16' }), TODAY), 'Expired')
    assert.equal(campaignStatus(campaign({ end: '2026-12-16', rules: [] }), TODAY), 'Expired')
    assert.equal(isExpired(campaign({ end: '2026-12-16' }), TODAY), true)
    assert.equal(isExpired(campaign({ end: TODAY }), TODAY), false)
  })
  it('gives a rule its own status from its own dates', () => {
    assert.equal(ruleStatus(rule({ end: '2026-12-12' }), TODAY), 'Expired')
    assert.equal(ruleStatus(rule(), TODAY), 'Live')
    assert.equal(ruleStatus(rule({ start: '2026-12-20' }), TODAY), 'Scheduled')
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
    assert.deepEqual(campaignCounts(list, TODAY), { total: 5, live: 1, scheduled: 1, draft: 2, expired: 1 })
  })
  it('lists what runs first and what ended last', () => {
    assert.deepEqual(sortCampaigns(list, TODAY).map((c) => c.id), ['c', 'd', 'b', 'e', 'a'])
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
