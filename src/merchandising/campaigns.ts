// Collection Campaigns: a campaign runs a set of scheduled rules (pinning, merchandising rules, promo
// cards) on a store's collections between two dates. Pure rules, shared by the target app's page and
// the replica of the current app; the wording is the new Merchandising UI's own.
//
// Days are ISO dates ("2026-12-01"), which compare as text. A campaign runs from 00:00 on its start
// day to 23:59 on its end day.

export type CampaignRuleKind = 'pinning' | 'merchandising' | 'promo'
export type CampaignStatus = 'Live' | 'Scheduled' | 'Draft' | 'Disabled' | 'Expired'
export type RuleStatus = 'Live' | 'Scheduled' | 'Expired'

export interface CampaignRule {
  id: string
  kind: CampaignRuleKind
  /** A pinning rule is named by its collection; a merchandising rule and a promo card have a title. */
  name: string
  collectionIds: string[]
  start: string
  end: string
  active: boolean
}

export interface Campaign<R extends CampaignRule = CampaignRule> {
  id: string
  name: string
  /** The list's "Active" switch. */
  enabled: boolean
  start: string
  end: string
  rules: R[]
}

export const NAME_MAX = 255

/**
 * Where a campaign stands today. One past its end is Expired whatever its switch says; one with no
 * rules has nothing to run and is a Draft; then the switch, then the dates.
 */
export function campaignStatus(campaign: Campaign, today: string): CampaignStatus {
  if (campaign.end < today) return 'Expired'
  if (!campaign.rules.length) return 'Draft'
  if (!campaign.enabled) return 'Disabled'
  return campaign.start > today ? 'Scheduled' : 'Live'
}

export function ruleStatus(rule: Pick<CampaignRule, 'start' | 'end'>, today: string): RuleStatus {
  if (rule.end < today) return 'Expired'
  return rule.start > today ? 'Scheduled' : 'Live'
}

/** An expired campaign can't be switched on, and its rules can't be added to or edited, until its dates are extended. */
export const isExpired = (campaign: Campaign, today: string) => campaign.end < today

/** The dates the campaign's rules span, or null with no rules. */
export function ruleCoverage(rules: Pick<CampaignRule, 'start' | 'end'>[]): { start: string; end: string } | null {
  if (!rules.length) return null
  return {
    start: rules.reduce((first, rule) => (rule.start < first ? rule.start : first), rules[0]!.start),
    end: rules.reduce((last, rule) => (rule.end > last ? rule.end : last), rules[0]!.end),
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** "2026-12-01" → "Dec 1, 2026". */
export function dayLabel(day: string): string {
  const [year, month, date] = day.split('-').map(Number)
  return `${MONTHS[(month ?? 1) - 1]} ${date}, ${year}`
}
export const rangeLabel = (start: string, end: string) => `${dayLabel(start)} - ${dayLabel(end)}`

/** What stops a campaign's details from being saved, in the UI's words. Empty when it can be saved. */
export function campaignProblems(
  draft: { name: string; start: string; end: string },
  rules: Pick<CampaignRule, 'start' | 'end'>[],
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
  else if (covered && (draft.start > covered.start || draft.end < covered.end)) {
    problems.dates = `Campaign must at least cover the dates of existing rules (${rangeLabel(covered.start, covered.end)}).`
  }
  return problems
}

/** A rule runs inside its campaign's dates. */
export const ruleFitsCampaign = (rule: Pick<CampaignRule, 'start' | 'end'>, campaign: Pick<Campaign, 'start' | 'end'>) =>
  !!rule.start && !!rule.end && rule.start <= rule.end && rule.start >= campaign.start && rule.end <= campaign.end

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
export function campaignCounts(campaigns: Campaign[], today: string) {
  const counts = { total: campaigns.length, live: 0, scheduled: 0, draft: 0, expired: 0 }
  for (const campaign of campaigns) {
    const status = campaignStatus(campaign, today)
    if (status === 'Live') counts.live += 1
    else if (status === 'Scheduled') counts.scheduled += 1
    else if (status === 'Expired') counts.expired += 1
    else counts.draft += 1
  }
  return counts
}

const ORDER: CampaignStatus[] = ['Live', 'Scheduled', 'Draft', 'Disabled', 'Expired']
/** The list's order: what is running first, what has ended last, and within a status the latest start first. */
export function sortCampaigns<C extends Campaign>(campaigns: C[], today: string): C[] {
  return [...campaigns].sort((a, b) =>
    ORDER.indexOf(campaignStatus(a, today)) - ORDER.indexOf(campaignStatus(b, today)) || b.start.localeCompare(a.start) || a.name.localeCompare(b.name))
}
