/** The apps that work with Maropost, and which this account has connected: the App Directory, Settings › Integrations and the side menu read this one list. */
export interface IntegrationApp {
  name: string
  category: 'Commerce' | 'CRM' | 'Automation' | 'Productivity' | 'Advertising' | 'SMS' | 'Payments' | 'Analytics'
  icon: string
  connected: boolean
  desc: string
}

export const INTEGRATION_APPS: readonly IntegrationApp[] = [
  { name: 'Shopify', category: 'Commerce', icon: 'shopping-bag', connected: true, desc: 'Sync orders, customers, and product catalogs automatically.' },
  { name: 'Salesforce', category: 'CRM', icon: 'cloud', connected: true, desc: 'Bi-directional sync for leads and engagement data.' },
  { name: 'Zapier', category: 'Automation', icon: 'zap', connected: false, desc: 'Trigger complex workflows across 5000+ external apps.' },
  { name: 'Google Workspace', category: 'Productivity', icon: 'calendar', connected: false, desc: 'Connect calendar and document templates.' },
  { name: 'Facebook Ads', category: 'Advertising', icon: 'megaphone', connected: true, desc: 'Automatically sync custom audiences and conversion events.' },
  { name: 'Twilio', category: 'SMS', icon: 'message-square', connected: true, desc: 'Enterprise SMS gateway for transactional alerts.' },
  { name: 'Stripe', category: 'Payments', icon: 'credit-card', connected: true, desc: 'Payment and subscription data sync.' },
  { name: 'Google Analytics', category: 'Analytics', icon: 'chart-column', connected: true, desc: 'Campaign performance tracking.' },
  { name: 'WooCommerce', category: 'Commerce', icon: 'code-xml', connected: false, desc: 'Connect your WooCommerce store.' },
  { name: 'Neto', category: 'Commerce', icon: 'store', connected: false, desc: 'Neto e-commerce platform sync.' },
  { name: 'HubSpot', category: 'CRM', icon: 'git-merge', connected: false, desc: 'Two-way CRM sync.' },
]
