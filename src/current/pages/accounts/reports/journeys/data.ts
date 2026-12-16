// Journey Reports' rows: four sample journeys, parents summing their send emails
// (docs/current-app/specs/journey-reports.md).
import { ago, liveDateTime } from '../../../../kit/seed'

export interface JourneyEmail {
  id: string
  name: string
  sent: number
  delivered: number
  opens: number
  clicks: number
  bounces: number
  revenue: string
  updatedAt: string
}

export interface JourneyRow {
  id: number
  name: string
  sent: number
  delivered: number
  opens: number
  clicks: number
  bounces: number
  revenue: string
  updatedAt: string
  emails: JourneyEmail[]
}

function journey(id: number, name: string, daysAgo: number, counts: [number, number, number, number, number] | null): JourneyRow {
  const updatedAt = liveDateTime(ago(daysAgo, id * 13))
  const [sent, delivered, opens, clicks, bounces] = counts ?? [0, 0, 0, 0, 0]
  const emails: JourneyEmail[] = counts
    ? [{ id: `${id}-1`, name: `${name} - Email 1`, sent, delivered, opens, clicks, bounces, revenue: '$0', updatedAt }]
    : []
  return { id, name, sent, delivered, opens, clicks, bounces, revenue: '$0', updatedAt, emails }
}

export const journeyRows: JourneyRow[] = [
  journey(1, 'Welcome series test', 4, null),
  journey(2, 'Abandoned cart campaign created for the shop: Demo Outlet', 51, null),
  journey(3, 'Abandoned cart campaign created for the shop: Demo Store POS', 120, [4, 0, 0, 0, 4]),
  journey(4, 'Abandoned cart campaign created for the shop: Demo Store Default', 130, null),
]
