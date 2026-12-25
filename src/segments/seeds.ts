// The account's sample segments, each with the Next-Gen rules its description states, so Edit
// opens the builder on them. Names, descriptions and counts are as before: Da Vinci matches
// requests against them (src/davinci/segmentRequest.ts). Pure — tests/segments/seeds.test.ts.

import { blankCriterion, type Segment, type SegmentBuilderModel, type StoredCriterion } from './model.ts'

const c = (patch: Partial<StoredCriterion>): StoredCriterion => ({ ...blankCriterion(), ...patch })
const one = (connector: 'AND' | 'OR', ...criteria: StoredCriterion[]): SegmentBuilderModel => ({
  includeAllActive: false,
  rules: [{ connector, criteria }],
})

const orders = (patch: Partial<StoredCriterion>) => c({ category: 'Purchase Activity', field: 'Placed Orders', ...patch })
const email = (field: string, patch: Partial<StoredCriterion> = {}) => c({ category: 'Campaign Activity', field, ...patch })
const list = (patch: Partial<StoredCriterion>) => c({ category: 'Membership', field: 'Lists', ...patch })
const none = (days: number) => ({ frequency: 'Nothing', recency: 'In The Past', recencyValue: String(days) })

/** A sample as it came: an account someone signed up for listed them too, and one that saved a segment then has them kept beside it. */
export function isSampleSegment(segment: Segment): boolean {
  return seedSegments().some(({ id, name, description }) => segment.id === id && segment.name === name && segment.description === description)
}

export function seedSegments(): Segment[] {
  return [
    { id: 1, name: 'High Value Customers', description: 'Contacts with LTV > $500', count: 1842, type: 'Dynamic', status: 'Active', lastCalc: '2026-03-07',
      matchLogic: 'all', nextGen: one('AND', c({ category: 'Purchase Activity', field: 'Lifetime Value', monetaryOperator: 'Greater Than', monetaryValue: '500' })) },
    { id: 2, name: 'Lapsed 90 Days', description: 'No activity in 90+ days', count: 4201, type: 'Dynamic', status: 'Active', lastCalc: '2026-03-07',
      matchLogic: 'all', nextGen: one('AND', orders(none(90)), email('Opened Emails', none(90)), email('Clicked Emails', none(90))) },
    { id: 3, name: 'Newsletter Subscribers', description: 'Opted in to weekly newsletter', count: 18432, type: 'Static', status: 'Active', lastCalc: '2026-03-06',
      matchLogic: 'all', nextGen: one('AND', list({ subscriptionType: 'Email', listName: 'Newsletter Subscribers' })) },
    { id: 4, name: 'Abandoned Cart - 7 Days', description: 'Cart abandoned in last 7 days', count: 892, type: 'Dynamic', status: 'Active', lastCalc: '2026-03-07',
      matchLogic: 'all', nextGen: one('AND', c({ category: 'Site Visits', field: 'Entered Funnel' }), orders(none(7))) },
    { id: 5, name: 'VIP Members', description: 'Tagged as VIP or Loyalty tier', count: 312, type: 'Static', status: 'Active', lastCalc: '2026-03-05',
      matchLogic: 'all', nextGen: one('OR', list({ listName: 'VIP Customer Circle' }), c({ field: 'RFM Group', operator: 'Loyal' })) },
    { id: 6, name: 'New Signups - 30 Days', description: 'Joined in the last 30 days', count: 2341, type: 'Dynamic', status: 'Active', lastCalc: '2026-03-07',
      matchLogic: 'all', nextGen: one('AND', c({ field: 'created_at', operator: 'In The Past', value: '30' })) },
    { id: 7, name: 'Repeat Buyers', description: '2+ orders in any period', count: 5621, type: 'Dynamic', status: 'Active', lastCalc: '2026-03-06',
      matchLogic: 'all', nextGen: one('AND', orders({ frequency: 'At Least', frequencyValue: '2' })) },
    { id: 8, name: 'SMS Opted-In', description: 'Consented to SMS marketing', count: 7892, type: 'Static', status: 'Active', lastCalc: '2026-03-04',
      matchLogic: 'all', nextGen: one('AND', list({ subscriptionType: 'SMS' })) },
    { id: 9, name: 'Bounced Emails', description: 'Hard or soft email bounces', count: 1243, type: 'Dynamic', status: 'Active', lastCalc: '2026-03-07',
      matchLogic: 'all', nextGen: one('AND', email('Was Sent Emails'), email('Received Emails', { frequency: 'Nothing' })) },
    { id: 10, name: 'Re-Engagement Targets', description: '120+ days inactive, still subscribed', count: 3102, type: 'Dynamic', status: 'Paused', lastCalc: '2026-02-28',
      matchLogic: 'all', nextGen: one('AND', email('Opened Emails', none(120)), email('Clicked Emails', none(120))) },
    { id: 11, name: 'Flash Sale Buyers', description: 'Purchased during last flash sale', count: 4892, type: 'Static', status: 'Active', lastCalc: '2026-03-01',
      matchLogic: 'all', nextGen: one('AND', c({ category: 'Purchase Activity', field: 'Converted Campaigns' })) },
    { id: 12, name: 'Referral Program', description: 'Joined via referral link', count: 923, type: 'Static', status: 'Active', lastCalc: '2026-03-05',
      matchLogic: 'all', nextGen: one('AND', c({ category: 'Membership', field: 'Opted-in from forms' })) },
  ]
}
