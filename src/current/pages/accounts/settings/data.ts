// The Settings page's sections and cards, in live order (docs/current-app/specs/settings.md).
// A card's target is its live `<scope>:<path>`: scope `accounts` → /accounts/<id><path>,
// `commerce` → /commerce/<id><path>, `service` → /service/<id><path>.

export type SettingsScope = 'accounts' | 'commerce' | 'service'

export interface SettingsCard {
  label: string
  /** Lucide name nearest live's icon. */
  icon: string
  scope: SettingsScope
  path: string
}

export interface SettingsSection {
  key: string
  /** The section heading and its tab's label. */
  title: string
  icon: string
  cards: SettingsCard[]
}

export const SECTIONS: SettingsSection[] = [
  {
    key: 'connections',
    title: 'Connections',
    icon: 'link',
    cards: [
      { label: 'API Keys', icon: 'key-round', scope: 'accounts', path: '/settings/api-keys' },
      { label: 'JSON Web Token', icon: 'code', scope: 'accounts', path: '/settings/token' },
      { label: 'SFTP Access', icon: 'folder-key', scope: 'accounts', path: '/settings/sftp_access' },
      { label: 'SFTP Import and Export', icon: 'folder-sync', scope: 'commerce', path: '/settings/sftp' },
      { label: 'HTTP Post URL', icon: 'globe', scope: 'accounts', path: '/settings/http-post-url' },
      { label: 'Conversion Attribution', icon: 'shield-check', scope: 'accounts', path: '/settings/conversion-attribute' },
    ],
  },
  {
    key: 'dns-setup',
    title: 'DNS Setup',
    icon: 'server',
    cards: [
      { label: 'Sending Domains', icon: 'send', scope: 'accounts', path: '/settings/sending-domains' },
      { label: 'Link Tracking Domains', icon: 'link', scope: 'accounts', path: '/settings/link-tracking-domains' },
      { label: 'SMS Link Tracking Domains', icon: 'message-square-more', scope: 'accounts', path: '/settings/sms-link-tracking-domains' },
      { label: 'Brand Management', icon: 'picture-in-picture-2', scope: 'accounts', path: '/brands' },
    ],
  },
  {
    key: 'contacts',
    title: 'Contacts',
    icon: 'users',
    cards: [
      { label: 'Global Suppression Lists', icon: 'ban', scope: 'accounts', path: '/settings/global-suppression-lists' },
      { label: 'Bulk Delete Contacts', icon: 'trash-2', scope: 'accounts', path: '/settings/bulk-delete-contacts' },
      { label: 'Cleansing Rules', icon: 'funnel', scope: 'accounts', path: '/cleansing_rules' },
    ],
  },
  {
    key: 'campaigns',
    title: 'Campaigns',
    icon: 'megaphone',
    cards: [
      { label: 'Test Campaign Subject Line', icon: 'flask-conical', scope: 'accounts', path: '/settings/campaign-subject-line' },
      { label: 'SMS Campaign Compliance', icon: 'scan-search', scope: 'accounts', path: '/settings/sms-compliance-settings' },
      { label: 'SMS Keywords', icon: 'message-square-more', scope: 'accounts', path: '/mobile_keywords' },
      { label: 'Permitted SMS Sending Hours', icon: 'clock', scope: 'accounts', path: '/settings/sms-permitted-hours-settings' },
      { label: 'Opt-out Rate limits', icon: 'gauge', scope: 'accounts', path: '/settings/opt-out-rate-limits' },
      { label: 'Sending Numbers', icon: 'phone', scope: 'accounts', path: '/settings/sending-numbers' },
      { label: 'Web Analytics Query Parameters', icon: 'link-2', scope: 'accounts', path: '/settings/web-analytics-query-parameters' },
    ],
  },
  {
    key: 'store-setup',
    title: 'Store Setup',
    icon: 'store',
    cards: [
      { label: 'Region', icon: 'earth', scope: 'commerce', path: '/settings/region' },
      { label: 'Account Config', icon: 'user-cog', scope: 'commerce', path: '/settings/account-configuration' },
      { label: 'Manage Reasons', icon: 'circle-help', scope: 'commerce', path: '/settings/reasons' },
      { label: 'Locations', icon: 'warehouse', scope: 'commerce', path: '/settings/locations' },
      { label: 'Product Categories', icon: 'shapes', scope: 'commerce', path: '/settings/categories' },
      { label: 'Taxes', icon: 'receipt', scope: 'commerce', path: '/settings/taxes' },
      { label: 'Packages', icon: 'package', scope: 'commerce', path: '/settings/packages' },
      { label: 'Fulfillment Agent', icon: 'headset', scope: 'commerce', path: '/settings/fulfillment-agent' },
      { label: 'Shipping Settings', icon: 'truck', scope: 'commerce', path: '/settings/shipping-options/shipstation' },
    ],
  },
  {
    key: 'others',
    title: 'Others',
    icon: 'ellipsis',
    cards: [
      { label: '301 Redirects', icon: 'arrow-down-up', scope: 'commerce', path: '/settings/301-redirects' },
      { label: 'Custom Domains', icon: 'globe', scope: 'commerce', path: '/settings/custom-domains' },
      { label: 'Custom Fields', icon: 'notebook-pen', scope: 'commerce', path: '/settings/custom-fields' },
      { label: 'Archives', icon: 'archive', scope: 'accounts', path: '/archive' },
    ],
  },
  {
    key: 'service',
    title: 'Service',
    icon: 'network',
    cards: [
      { label: 'Reply Templates', icon: 'reply', scope: 'service', path: '/settings/reply-templates' },
      { label: 'Ticket Types', icon: 'ticket', scope: 'service', path: '/settings/ticket-types' },
      { label: 'Ticket Tags', icon: 'tag', scope: 'service', path: '/tags' },
      { label: 'Inboxes', icon: 'mail', scope: 'service', path: '/settings/inboxes' },
      { label: 'Agent Settings', icon: 'headset', scope: 'service', path: '/settings/agents' },
    ],
  },
  {
    key: 'integrations',
    title: 'Integrations',
    icon: 'puzzle',
    cards: [
      // Live shows the QuickBooks logo; there is no brand mark in the icon set.
      { label: 'QuickBooks Online', icon: 'book-open', scope: 'accounts', path: '/settings/quickbooks-integration' },
    ],
  },
]
