// The side menu's pages: every module, its groups and its pages, for an account. Pure: types
// and one function, no Vue and no `@/` imports, so Node can read it (Da Vinci's list of places,
// src/davinci/places.ts, is built from it). The sidebar (src/components/layout/AppSidebar.vue)
// draws it; whether an item is locked for the account is the sidebar's to decide.

import type { SubscriptionKey } from '../stores/useAccounts.ts'

export interface NavItem { title: string; route: string; external?: boolean; requires?: SubscriptionKey | SubscriptionKey[]; plgLock?: 'sms'; /** A count beside the title: what waits on the merchant there. */ badge?: string; /** Pages that belong to this item but have no menu entry of their own: a legacy address, a hub's own pages. The item's module is marked on them too. */ alsoActive?: string[] }
/** A cluster of a group's pages. With a title it has a heading; without one it is only set apart by a divider. */
export interface NavSubGroup { title?: string; isSubGroup: true; items: NavItem[] }
export interface NavGroup {
  /** What tells two groups apart; the title when absent. Needed when two groups share a title. */
  id?: string
  title: string
  icon: string
  singleRoute?: string
  /** Lit on its own page only: its address also starts those of pages that are not in the menu. */
  exact?: boolean
  badge?: string
  requires?: SubscriptionKey | SubscriptionKey[]
  /** Shown with the upgrade crown whatever the account holds: the menu says so itself. */
  locked?: boolean
  dividerAfter?: boolean
  items: (NavItem | NavSubGroup)[]
}

/**
 * A whole menu handed to the sidebar in place of this app's own. The replica of the current live
 * app (src/current/) draws the live menu with it.
 */
export interface SidebarMenu {
  groups: NavGroup[]
  /** Where the logo goes. */
  homeRoute: string
  /** The progress pill pinned above the menu ("Get Started 7/16"); none when absent. */
  progress?: { label: string; done: number; total: number; route: string }
  /** Every name fits the open menu, so no label repeats one at each click. */
  namesFit?: boolean
}

/** `waiting`: what needs an answer from the team, for the numbers beside the names. */
export function buildNavGroups(accountId: string, pendingApplications: number, waiting: { quotes?: number; emails?: number } = {}): NavGroup[] {
  const onlineSalesRoute = `/accounts/${accountId}/sales_channels?tab=web_store`
  const offlinePhysicalRoute = `/accounts/${accountId}/sales_channels?tab=offline_store`

  return [
    {
      title: 'Dashboards',
      icon: 'layout-dashboard',
      singleRoute: `/accounts/${accountId}/dashboard`,
      items: [
        { title: 'Home', route: `/accounts/${accountId}/dashboard` },
        { title: 'Manage', route: `/accounts/${accountId}/dashboards` },
        { title: 'Live', route: `/accounts/${accountId}/analytics/live_view` },
      ],
    },
    {
      title: 'Analytics',
      icon: 'line-chart',
      dividerAfter: true,
      singleRoute: `/accounts/${accountId}/analytics/monthly_totals`,
      items: [
        { title: 'Monthly Totals', route: `/accounts/${accountId}/analytics/monthly_totals` },
        { title: 'Sales by Order', route: `/accounts/${accountId}/analytics/orders` },
        { title: 'Dispatched Orders', route: `/accounts/${accountId}/analytics/dispatched_orders` },
        { title: 'Sales Summary', route: `/accounts/${accountId}/analytics/sales_summary` },
        { title: 'Refunds', route: `/accounts/${accountId}/analytics/refunds` },
        { title: 'Profit', route: `/accounts/${accountId}/analytics/profit` },
        { title: 'eRFM Report', route: `/accounts/${accountId}/erfm_report` },
        { title: 'Campaign Reports', route: `/accounts/${accountId}/reports` },
        { title: 'Recurring Campaign Reports', route: `/accounts/${accountId}/reports/recurring_campaign_report` },
        { title: 'A/B Campaign Reports', route: `/accounts/${accountId}/ab_reports` },
        { title: 'Test Campaign Reports', route: `/accounts/${accountId}/analytics/test_campaign_reports` },
        { title: 'Website Reports', route: `/accounts/${accountId}/analytics/website_reports` },
        { title: 'Journey Reports', route: `/accounts/${accountId}/analytics/journey_reports` },
        { title: 'Custom Reports', route: `/accounts/${accountId}/analytics/custom_reports` },
        { title: 'Transactional Email Reports', route: `/accounts/${accountId}/analytics/transactional_reports` },
        { title: 'Log Inspector', route: `/accounts/${accountId}/analytics/log_inspector` },
      ],
    },
    {
      title: 'CDP',
      icon: 'users',
      singleRoute: `/accounts/${accountId}/contacts`,
      items: [
        { title: 'All Contacts', route: `/accounts/${accountId}/contacts` },
        { title: 'Contact Lists', route: `/accounts/${accountId}/lists` },
        { title: 'Segments', route: `/accounts/${accountId}/segments` },
        { title: 'Contact Fields', route: `/accounts/${accountId}/contact_fields` },
        { title: 'Contact Tags', route: `/accounts/${accountId}/tags` },
        { title: 'Relational Tables', route: `/accounts/${accountId}/relational_tables` },
        { title: 'SQL Queries', route: `/accounts/${accountId}/sql_queries` },
        { title: 'Secure Lists', route: `/accounts/${accountId}/secure_lists` },
        { title: 'Web Tracking', route: `/accounts/${accountId}/web_tracking` },
      ],
    },
    {
      title: 'Products',
      icon: 'package',
      requires: ['commerce', 'retail'],
      dividerAfter: true,
      singleRoute: `/commerce/${accountId}/products`,
      items: [
        { title: 'Product Recommendations', route: `/commerce/${accountId}/product_recommendations`, requires: 'commerce' },
        { title: 'Products', route: `/commerce/${accountId}/products` },
        { title: 'Collections', route: `/commerce/${accountId}/products/collections` },
        { title: 'Size Charts', route: `/commerce/${accountId}/products/size_charts` },
        { title: 'Inventory', route: `/commerce/${accountId}/inventory` },
        { title: 'Stocktakes', route: `/commerce/${accountId}/inventory?view=stocktakes` },
        { title: 'Reservations', route: `/commerce/${accountId}/inventory/reservations` },
      ],
    },
    {
      title: 'Commerce',
      icon: 'shopping-cart',
      requires: ['commerce', 'retail'],
      singleRoute: `/commerce/${accountId}/orders`,
      items: [
        // Web storefronts are Commerce Cloud only; POS channels live under Retail.
        { title: 'Sales Channels', route: onlineSalesRoute, requires: 'commerce' },
        {
          title: 'Orders',
          isSubGroup: true,
          items: [
            { title: 'Sales Orders', route: `/commerce/${accountId}/orders` },
            { title: 'Draft Orders', route: `/commerce/${accountId}/orders/drafts` },
            { title: 'Fulfillment', route: `/commerce/${accountId}/fulfillments` },
          ],
        },
        {
          title: 'Subscriptions',
          isSubGroup: true,
          items: [
            { title: 'Subscribers', route: `/commerce/${accountId}/subscriptions/subscribers` },
            { title: 'Plans', route: `/commerce/${accountId}/subscriptions/plans` },
            { title: 'Settings', route: `/commerce/${accountId}/subscriptions/settings` },
          ],
        },
        {
          // Selling to other businesses: who may buy on trade terms, and what they pay.
          title: 'B2B',
          isSubGroup: true,
          items: [
            { title: 'Business Applications', route: `/accounts/${accountId}/wholesale_applications`, requires: 'commerce', badge: pendingApplications ? String(pendingApplications) : undefined },
            { title: 'Companies', route: `/accounts/${accountId}/companies`, requires: 'commerce' },
            { title: 'Quotes', route: `/accounts/${accountId}/b2b/quotes`, requires: 'commerce', badge: waiting.quotes ? String(waiting.quotes) : undefined },
            { title: 'Emailed Orders', route: `/accounts/${accountId}/b2b/emailed-orders`, requires: 'commerce', badge: waiting.emails ? String(waiting.emails) : undefined },
            { title: 'Invoices', route: `/accounts/${accountId}/b2b/invoices`, requires: 'commerce' },
            { title: 'Statements', route: `/accounts/${accountId}/b2b/statements`, requires: 'commerce' },
            { title: 'Price Lists', route: `/commerce/${accountId}/price-lists` },
            { title: 'Product Access', route: `/commerce/${accountId}/product-access` },
            { title: 'B2B Settings', route: `/accounts/${accountId}/b2b/settings`, alsoActive: [`/accounts/${accountId}/b2b/custom-fields`], requires: 'commerce' },
          ],
        },
        {
          title: 'Promotions',
          isSubGroup: true,
          items: [
            { title: 'Promotions', route: `/commerce/${accountId}/promotions`, alsoActive: [`/commerce/${accountId}/coupons`] },
            { title: 'Custom Gift Cards', route: `/commerce/${accountId}/custom_gift_cards` },
            { title: 'Purchasable Gift Cards', route: `/commerce/${accountId}/purchasable_gift_cards` },
          ],
        },
      ],
    },
    {
      // Retail is a POS-operations workspace: the global entry opens it, the
      // in-workspace rail carries operations, catalog links and setup.
      title: 'Retail',
      icon: 'store',
      requires: 'retail',
      singleRoute: `/commerce/${accountId}/retail`,
      items: [
        { title: 'Overview', route: `/commerce/${accountId}/retail` },
        { title: 'Transactions', route: `/commerce/${accountId}/retail/transactions` },
        { title: 'POS Preview', route: `/commerce/${accountId}/retail/pos-preview` },
        { title: 'Stores', route: offlinePhysicalRoute },
      ],
    },
    {
      title: 'Marketing',
      icon: 'megaphone',
      singleRoute: `/accounts/${accountId}/marketing`,
      items: [
        {
          title: 'Campaigns',
          isSubGroup: true,
          items: [
            { title: 'Email Campaigns', route: `/accounts/${accountId}/campaigns` },
            { title: 'SMS Campaigns', route: `/accounts/${accountId}/sms_campaigns`, plgLock: 'sms' },
            { title: 'Transactional Email', route: `/accounts/${accountId}/transactional_campaigns` },
            { title: 'Transactional SMS', route: `/accounts/${accountId}/transactional_sms`, plgLock: 'sms' },
            { title: 'Campaign Tags', route: `/accounts/${accountId}/campaign_tags` },
          ],
        },
        {
          title: 'Acquisition',
          isSubGroup: true,
          items: [
            { title: 'Acquisition Forms', route: `/accounts/${accountId}/acquisition/forms` },
            { title: 'Landing Pages', route: `/accounts/${accountId}/landing_pages` },
            { title: 'Landing Page Templates', route: `/accounts/${accountId}/landing_pages/template` },
            { title: 'Lead Ads', route: `/accounts/${accountId}/lead_ads` },
          ],
        },
        {
          title: 'Automation',
          isSubGroup: true,
          items: [
            { title: 'Journeys', route: `/accounts/${accountId}/journeys` },
            { title: 'Data Journeys', route: `/accounts/${accountId}/data_journeys` },
          ],
        },
        {
          title: 'Content',
          route: `/accounts/${accountId}/content`,
          alsoActive: [
            'contents', 'dynamic_contents', 'folders', 'footers', 'image_groups', 'content_feeds',
            'coupon_banks', 'preference_pages', 'live_content_images', 'archive', 'content_templates',
          ].map((page) => `/accounts/${accountId}/${page}`),
        },
      ],
    },
    {
      title: 'Service',
      icon: 'headset',
      requires: 'service',
      singleRoute: `/service/${accountId}/tickets`,
      items: [
        { title: 'Tickets', route: `/service/${accountId}/tickets` },
      ],
    },
    {
      // Merchandising is channel-scoped (like Sales Channels): the global entry
      // opens the channel selector; sections live in the in-workspace rail.
      title: 'Merchandise',
      icon: 'sliders-horizontal',
      requires: 'commerce',
      singleRoute: `/commerce/${accountId}/merchandising`,
      items: [
        { title: 'Select sales channel', route: `/commerce/${accountId}/merchandising` },
      ],
    },
    {
      // Maropay is the account's payments workspace (rail shell): the global
      // entry opens the overview; setup, stores and settings live in the rail.
      title: 'Maropay',
      icon: 'wallet',
      requires: 'commerce',
      singleRoute: `/accounts/${accountId}/maropay`,
      items: [
        { title: 'Overview', route: `/accounts/${accountId}/maropay` },
        { title: 'Transactions', route: `/accounts/${accountId}/maropay/transactions` },
        { title: 'Payouts', route: `/accounts/${accountId}/maropay/payouts` },
        { title: 'Disputes', route: `/accounts/${accountId}/maropay/disputes` },
        { title: 'Settings', route: `/accounts/${accountId}/maropay/settings` },
      ],
    },
    {
      title: 'Da Vinci AI',
      icon: 'sparkles',
      badge: 'NEW',
      singleRoute: `/accounts/${accountId}/da-vinci`,
      dividerAfter: true,
      items: [
        { title: 'Overview', route: `/accounts/${accountId}/da-vinci` },
        { title: 'Chatbots', route: `/accounts/${accountId}/chatbot`, requires: ['service', 'commerce'] },
        { title: 'Ask Da Vinci', route: `/accounts/${accountId}/da-vinci/copilot`, requires: 'davinci' },
        { title: 'AI experience', route: `/accounts/${accountId}/da-vinci/experience`, requires: 'davinci' },
      ],
    },
    {
      title: 'Apps',
      icon: 'puzzle',
      singleRoute: `/accounts/${accountId}/app_store`,
      items: [],
    },
  ]
}
