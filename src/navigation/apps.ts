/**
 * The apps in the App Directory, and the connected ones under Apps in the side menu: one main partner
 * for each thing Maropost leaves to a specialist (reviews, loyalty and referrals, shipping, accounting).
 * Nothing Maropost does itself (a store, CRM, ads, SMS) is listed here.
 */
export interface AppListing {
  id: string
  name: string
  category: string
  icon: string
  connected: boolean
  desc: string
  /** Its tile in the App Directory (AppMark): a colour of its own, and initials where it has no glyph. */
  mark: 'reviewsIo' | 'lootly' | 'shipstation' | 'quickbooks' | 'zapier' | 'googleWorkspace'
  initials?: string
}

export const APPS: AppListing[] = [
  { id: 'reviews-io', name: 'REVIEWS.io', category: 'Reviews', icon: 'star', connected: true, desc: 'Ask for a review after each order, and show ratings in your store.', mark: 'reviewsIo' },
  { id: 'lootly', name: 'Lootly', category: 'Loyalty and referrals', icon: 'gift', connected: true, desc: 'Reward repeat customers with points, and thank them for referring friends.', mark: 'lootly' },
  { id: 'shipstation', name: 'ShipStation', category: 'Shipping', icon: 'truck', connected: true, desc: 'Compare carrier rates, print labels and send tracking to customers.', mark: 'shipstation' },
  { id: 'quickbooks', name: 'QuickBooks', category: 'Accounting', icon: 'calculator', connected: false, desc: 'Send sales, refunds and fees to your books.', mark: 'quickbooks', initials: 'qb' },
  { id: 'zapier', name: 'Zapier', category: 'Automation', icon: 'zap', connected: false, desc: 'Trigger complex workflows across 5000+ external apps.', mark: 'zapier' },
  { id: 'google-workspace', name: 'Google Workspace', category: 'Productivity', icon: 'calendar', connected: false, desc: 'Connect calendar and document templates.', mark: 'googleWorkspace', initials: 'G' },
]

export const CONNECTED_APPS = APPS.filter((app) => app.connected)

/** The directory as an account has it: one that someone signed up for has connected no app. */
export const appsFor = (signedUp: boolean): AppListing[] => (signedUp ? APPS.map((app) => ({ ...app, connected: false })) : APPS)
