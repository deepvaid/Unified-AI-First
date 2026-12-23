// Collection Campaigns: a campaign runs a set of scheduled rules (pinning, merchandising rules, promo
// cards) on a store's collections between two dates. Pure rules, shared by the target app's page and
// the replica of the current app; the wording is the new Merchandising UI's own.
//
// Days are ISO dates ("2026-12-01") and moments ISO minutes ("2026-12-01T09:30"), which compare as
// text. A campaign runs from 00:00 on its start day to 23:59 on its end day, or between the times it
// has, read in the browser's own time zone, which the pages name.

export type CampaignRuleKind = 'pinning' | 'merchandising' | 'promo'
export type CampaignStatus = 'Live' | 'Scheduled' | 'Draft' | 'Disabled' | 'Expired'
export type RuleStatus = 'Live' | 'Scheduled' | 'Disabled' | 'Expired'

export interface CampaignRule {
  id: string
  kind: CampaignRuleKind
  /** A pinning rule is named by its collection; a merchandising rule and a promo card have a title. */
  name: string
  collectionIds: string[]
  start: string
  end: string
  /** The times on its first and last day; all day when left out. */
  startTime?: string
  endTime?: string
  active: boolean
}

export interface Campaign<R extends CampaignRule = CampaignRule> {
  id: string
  name: string
  /** The list's "Active" switch. */
  enabled: boolean
  start: string
  end: string
  /** The times on its first and last day; all day when left out. */
  startTime?: string
  endTime?: string
  rules: R[]
}

export const NAME_MAX = 255

/** The dates a campaign or a rule runs between, with the times on its first and last day. */
export interface CampaignSpan {
  start: string
  end: string
  startTime?: string
  endTime?: string
}
/** All day: from the first minute of the start day to the last of the end day. */
export const ALL_DAY = { startTime: '00:00', endTime: '23:59' }

/** The moment a span starts, and the one it ends at: "2026-12-22T23:30". */
const startsAt = (span: CampaignSpan) => `${span.start}T${span.startTime ?? ALL_DAY.startTime}`
const endsAt = (span: CampaignSpan) => `${span.end}T${span.endTime ?? ALL_DAY.endTime}`

/**
 * Where a campaign stands at the moment `now`. One past its end is Expired whatever its switch says;
 * one with no rules has nothing to run and is a Draft; then the switch, then the dates and times.
 */
export function campaignStatus(campaign: Campaign, now: string): CampaignStatus {
  if (isExpired(campaign, now)) return 'Expired'
  if (!campaign.rules.length) return 'Draft'
  if (!campaign.enabled) return 'Disabled'
  return startsAt(campaign) > now ? 'Scheduled' : 'Live'
}

/** When a rule runs. One saved without times starts and ends with its campaign on the days they share. */
export function ruleSpan(rule: CampaignSpan, campaign: CampaignSpan): CampaignSpan {
  return {
    start: rule.start,
    end: rule.end,
    startTime: rule.startTime ?? (rule.start === campaign.start ? campaign.startTime : undefined),
    endTime: rule.endTime ?? (rule.end === campaign.end ? campaign.endTime : undefined),
  }
}

/** Where a rule stands: a switched-off campaign runs none of its rules. */
export function ruleStatus(rule: CampaignSpan, campaign: CampaignSpan & Pick<Campaign, 'enabled'>, now: string): RuleStatus {
  const span = ruleSpan(rule, campaign)
  if (endsAt(span) <= now) return 'Expired'
  if (!campaign.enabled) return 'Disabled'
  return startsAt(span) > now ? 'Scheduled' : 'Live'
}

/** An expired campaign can't be switched on, and its rules can't be added to or edited, until its dates are extended. */
export const isExpired = (campaign: CampaignSpan, now: string) => endsAt(campaign) <= now

/** The dates the campaign's rules span, with the times of the first and the last, or null with no rules. */
export function ruleCoverage(rules: CampaignSpan[]): CampaignSpan | null {
  if (!rules.length) return null
  const first = rules.reduce((a, b) => (startsAt(b) < startsAt(a) ? b : a))
  const last = rules.reduce((a, b) => (endsAt(b) > endsAt(a) ? b : a))
  return {
    start: first.start,
    end: last.end,
    ...(first.startTime ? { startTime: first.startTime } : {}),
    ...(last.endTime ? { endTime: last.endTime } : {}),
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** "2026-12-01" → "Dec 1, 2026". */
export function dayLabel(day: string): string {
  const [year, month, date] = day.split('-').map(Number)
  return `${MONTHS[(month ?? 1) - 1]} ${date}, ${year}`
}
export const rangeLabel = (start: string, end: string) => `${dayLabel(start)} - ${dayLabel(end)}`

/** "Dec 1, 2026 - Dec 26, 2026", with the times when it does not run all day: "Dec 1, 2026, 10:30 - Dec 26, 2026, 10:29". */
export function spanLabel(span: CampaignSpan): string {
  const { startTime = ALL_DAY.startTime, endTime = ALL_DAY.endTime } = span
  if (startTime === ALL_DAY.startTime && endTime === ALL_DAY.endTime) return rangeLabel(span.start, span.end)
  return `${dayLabel(span.start)}, ${startTime} - ${dayLabel(span.end)}, ${endTime}`
}

/** "Dec 1, 2026, 00:00 – Dec 26, 2026, 23:59": the moments a span runs between. */
export const runsLabel = (span: CampaignSpan) =>
  `${dayLabel(span.start)}, ${span.startTime ?? ALL_DAY.startTime} – ${dayLabel(span.end)}, ${span.endTime ?? ALL_DAY.endTime}`

/** "Asia/Calcutta, UTC+05:30": the zone a schedule is read in, from the minutes it is behind UTC. */
export function timeZoneLabel(zone = Intl.DateTimeFormat().resolvedOptions().timeZone, minutesBehindUtc = new Date().getTimezoneOffset()): string {
  const ahead = -minutesBehindUtc
  const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')
  return `${zone}, UTC${ahead < 0 ? '-' : '+'}${pad(Math.abs(ahead) / 60)}:${pad(Math.abs(ahead) % 60)}`
}

/** What stops a campaign's details from being saved, in the UI's words. Empty when it can be saved. */
export function campaignProblems(
  draft: { name: string } & CampaignSpan,
  rules: CampaignSpan[],
  today: string,
): { name?: string; dates?: string } {
  const problems: { name?: string; dates?: string } = {}
  const name = draft.name.trim()
  if (!name) problems.name = 'Campaign name is required'
  else if (name.length > NAME_MAX) problems.name = `Campaign name must be ${NAME_MAX} characters or fewer`

  const covered = ruleCoverage(rules)
  if (!draft.start || !draft.end) problems.dates = 'A date range is required'
  else if (draft.end < draft.start) problems.dates = 'End date must be on or after the start date'
  else if (draft.end <= today) problems.dates = 'End date can’t be in the past or today. Please select a future date.'
  else if (endsAt(draft) <= startsAt(draft)) problems.dates = 'End time must be after the start time'
  else if (covered && !rules.every((rule) => ruleFitsCampaign(rule, draft))) {
    problems.dates = `Campaign must at least cover the dates of existing rules (${spanLabel(covered)}).`
  }
  return problems
}

/** A rule runs inside its campaign's dates and times. */
export function ruleFitsCampaign(rule: CampaignSpan, campaign: CampaignSpan): boolean {
  const span = ruleSpan(rule, campaign)
  return !!rule.start && !!rule.end && startsAt(span) < endsAt(span) && startsAt(span) >= startsAt(campaign) && endsAt(span) <= endsAt(campaign)
}

/**
 * Collections a new rule of this kind can't take for these dates: another rule of the kind already
 * holds them on an overlapping day. `except` is the rule being edited.
 */
export function bookedCollections(campaign: Campaign, kind: CampaignRuleKind, start: string, end: string, except?: string): string[] {
  const overlaps = (rule: CampaignRule) => rule.start <= end && rule.end >= start
  return [...new Set(campaign.rules.filter((rule) => rule.kind === kind && rule.id !== except && overlaps(rule)).flatMap((rule) => rule.collectionIds))]
}

/** A copy to work on: switched off, its rules kept, named "Copy of …" (numbered when that is taken). */
export function duplicateCampaign<R extends CampaignRule>(campaign: Campaign<R>, id: string, takenNames: string[]): Campaign<R> {
  const base = `Copy of ${campaign.name}`
  let name = base
  for (let n = 2; takenNames.includes(name); n += 1) name = `${base} (${n})`
  return { ...campaign, id, name, enabled: false, rules: campaign.rules.map((rule, index) => ({ ...rule, id: `${id}-rule-${index + 1}`, collectionIds: [...rule.collectionIds] })) }
}

/** The Overview's five tiles. A switched-off campaign is counted with the drafts: neither is scheduled to run. */
export function campaignCounts(campaigns: Campaign[], now: string) {
  const counts = { total: campaigns.length, live: 0, scheduled: 0, draft: 0, expired: 0 }
  for (const campaign of campaigns) {
    const status = campaignStatus(campaign, now)
    if (status === 'Live') counts.live += 1
    else if (status === 'Scheduled') counts.scheduled += 1
    else if (status === 'Expired') counts.expired += 1
    else counts.draft += 1
  }
  return counts
}

const ORDER: CampaignStatus[] = ['Live', 'Scheduled', 'Draft', 'Disabled', 'Expired']
/** The list's order: what is running first, what has ended last, and within a status the latest start first. */
export function sortCampaigns<C extends Campaign>(campaigns: C[], now: string): C[] {
  return [...campaigns].sort((a, b) =>
    ORDER.indexOf(campaignStatus(a, now)) - ORDER.indexOf(campaignStatus(b, now)) || b.start.localeCompare(a.start) || a.name.localeCompare(b.name))
}
