// A store's Collection Campaigns (docs/current-app/specs/merchandising-unified.md, "Collection
// Campaigns"): sample campaigns in every status, dated from the sample today and kept for the visit,
// as merch.ts keeps a store's rules. The rules of a campaign (its status, what stops a save, which
// collections are booked) are src/merchandising/campaigns.ts; nothing here decides one.
import { reactive } from 'vue'
import { dayLabel, ruleFitsCampaign, type Campaign, type CampaignRule } from '@/merchandising/campaigns'
import { dateAgo } from '../../accounts/dashboard/data'
import { isoDate } from '../../../kit/seed'
import type { WebStore } from '../../../kit/stores'
import { useMerchPage, useStoreMerch, type Condition } from './merch'

/** The sample today as a campaign's day ("2026-12-15"). */
export const CAMPAIGN_TODAY = isoDate(dateAgo(0))

/** A campaign's rule with what its editor keeps: a pinning rule its products, a merchandising rule its conditions. */
export interface StoreCampaignRule extends CampaignRule {
  /** Pinning: the pinned product ids, in the order they are pinned. */
  pinned: string[]
  /** Merchandising: the Popularity Weight slider's stop. */
  weight: number
  /** Merchandising: its conditions. */
  conditions: Condition[]
}
export type StoreCampaign = Campaign<StoreCampaignRule>

/** The browser's time zone, as the scheduling notes name it. */
export const TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone

/** A campaign or a rule runs from 00:00 on its start day to 23:59 on its end day. */
export const startStamp = (day: string) => `${dayLabel(day)}, 00:00`
export const endStamp = (day: string) => `${dayLabel(day)}, 23:59`
/** "Dec 1, 2026, 00:00 – Dec 26, 2026, 23:59 (Europe/Stockholm)", or nothing while a date is missing. */
export const runsLabel = (start: string, end: string) => (start && end ? `${startStamp(start)} – ${endStamp(end)} (${TIME_ZONE})` : '')

/** A rule's own dates lie inside its campaign's. */
export const RULE_DATES_HINT = 'Rules can be scheduled for any date range within the campaign period.'
/** What stops a rule's dates from being saved, in the UI's words; empty when they can be. */
export function scheduleProblem(start: string, end: string, campaign: Pick<StoreCampaign, 'start' | 'end'>): string {
  if (!start || !end) return 'A date range is required'
  if (end < start) return 'End date must be on or after the start date'
  return ruleFitsCampaign({ start, end }, campaign) ? '' : RULE_DATES_HINT
}

const day = (fromToday: number) => isoDate(dateAgo(-fromToday))
const held = new Map<string, StoreCampaign[]>()

export function useStoreCampaigns(store: WebStore): StoreCampaign[] {
  const known = held.get(store.key)
  if (known) return known

  const merch = useStoreMerch(store)
  const [first, second, third] = merch.collections
  const brand = merch.products[0]?.brand
  let made = 0
  const rule = (kind: 'pinning' | 'merchandising', collection: typeof first, from: number, to: number, more: Partial<StoreCampaignRule> = {}): StoreCampaignRule[] =>
    collection
      ? [{
          id: `campaign-rule-${++made}`,
          kind,
          name: collection.name,
          collectionIds: [collection.id],
          start: day(from),
          end: day(to),
          active: true,
          pinned: kind === 'pinning' ? collection.productIds.slice(0, 3) : [],
          weight: 2,
          conditions: [],
          ...more,
        }]
      : []
  const promote = (name: string, level: Condition['level']): Partial<StoreCampaignRule> =>
    ({ name, conditions: brand ? [{ id: `campaign-condition-${made + 1}`, action: 'Promote', level, field: 'Brand', values: [brand] }] : [] })
  const campaign = (id: number, name: string, enabled: boolean, from: number, to: number, rules: StoreCampaignRule[] = []): StoreCampaign =>
    ({ id: `campaign-${id}`, name, enabled, start: day(from), end: day(to), rules })

  const campaigns = reactive<StoreCampaign[]>([
    // Live: a pinning rule for the whole run and a merchandising rule for its last weeks.
    campaign(1, 'Holiday Gift Guide', true, -14, 11, [
      ...rule('pinning', first, -14, 11),
      ...rule('merchandising', second ?? first, -7, 11, promote('Holiday best sellers first', 'Boost')),
    ]),
    campaign(2, 'New Year Refresh', true, 17, 47, rule('pinning', second ?? first, 17, 47)),
    // Drafts: no rules yet.
    campaign(3, 'Valentine’s Day Picks', true, 50, 61),
    campaign(4, 'Spring Preview', true, 76, 106),
    // Disabled: it has a rule and days left, and is switched off.
    campaign(5, 'Winter Clearance', false, -5, 25, rule('merchandising', third ?? first, -5, 25, promote('Clearance lines up front', 'Higher'))),
    // Expired.
    campaign(6, 'Cyber Week', true, -16, -9, [
      ...rule('pinning', first, -16, -9),
      ...rule('merchandising', second ?? first, -16, -12, promote('Cyber Week offers first', 'Boost')),
    ]),
    campaign(7, 'Black Friday Deals', true, -20, -17, rule('pinning', second ?? first, -20, -17)),
    campaign(8, 'Halloween Specials', false, -55, -45, rule('pinning', first, -55, -45)),
    campaign(9, 'Back to School', true, -120, -100),
  ])
  held.set(store.key, campaigns)
  return campaigns
}

/**
 * What a campaign's pages start from: the campaign its address names (none for an unknown id), the
 * store's campaigns and their addresses.
 */
export function useCampaignPage() {
  const page = useMerchPage()
  const campaigns = useStoreCampaigns(page.store)
  const listAt = page.at('smart-collections/campaigns')
  const campaign = campaigns.find((c) => c.id === String(page.route.params.campaignId))
  const editAt = `${listAt}/${campaign?.id ?? ''}/edit`
  /** "Smart Collections › Collection Campaigns › Edit Campaign › <last>", as a campaign's own pages trail. */
  const campaignTrail = (last: string) => page.trail('Smart Collections', ['Collection Campaigns', listAt], ['Edit Campaign', editAt], last)
  return { ...page, campaigns, campaign, listAt, editAt, campaignTrail }
}
