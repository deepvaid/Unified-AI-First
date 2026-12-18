// The segment builder's fixed lists, verbatim from live (docs/current-app/specs/segment-builder.md;
// the tooltip from the August record, docs/rebuild/new-segment/AUDIT.md, where it is not cut off).

/** "Select the category *", in live's order. */
export const CATEGORIES: string[] = [
  'Contact Attributes',
  'Purchase Activity',
  'Membership',
  'Relational Data',
  'Site Visits',
  'Campaign Activity',
]

/** The first five on 16 Dec; all nine on 2000290, 18 Dec. */
export const SEGMENT_PROMPTS: string[] = [
  'New subscribers within the last 30 days',
  'Subscribers who have not clicked or opened an email in the last 30 days',
  'Subscribers who have not purchased in the last 30 days',
  'Contacts whose domain is gmail.com',
  'Subscribers who have purchased at least 3 times in the last 90 days',
  'Contacts who have received atleast 5 emails on the month of May',
  'Subscribers who have made more than $1000 in purchases over the last 120 days',
  'Subscribers whose Lifetime value is more than $1000',
  'Subscribers who have clicked more than once in the last 30 days',
]

export const INCLUDE_ALL_TOOLTIP =
  'By default, segments only include contacts subscribed to at least one list. Checking this option will also include contacts that are not subscribed to any list and those that are unsubscribed from all lists. This still excludes contacts in the Do Not Mail list.'

export const MAX_CRITERIA = 100
