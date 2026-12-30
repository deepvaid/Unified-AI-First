// The live app's left menu (uat.maropost.com, account 2002172, read 15 Dec 2026), as data. Labels,
// order, grouping and dividers are the live menu's own; only the addresses gain the `/current`
// prefix. Pure: no Vue and no `@/` imports, so the route table can build its routes from it
// without pulling a page into the entry chunk.
//
// Live, a group's clusters are set apart by dividers and have no headings, so its sub-groups here
// carry no title. To change the menu, change it here to match live. Never add an item live does not have.
// One exception, at the product owner's ask (16 Dec 2026): Dashboard opens the account's dashboards
// (Commerce, Marketing, Service, Retail, those of the clouds it subscribes to), as phase one of the
// live dashboard will.

import type { NavGroup, SidebarMenu } from '../../navigation/appMenu.ts'
import { subscribedDashboards } from '../kit/subscriptions.ts'
import { cur } from '../paths.ts'

export function buildCurrentMenu(accountId: string): SidebarMenu {
  const a = (path: string) => cur(`/accounts/${accountId}${path}`)
  const c = (path: string) => cur(`/commerce/${accountId}${path}`)
  const s = (path: string) => cur(`/service/${accountId}${path}`)
  const dashboards = subscribedDashboards()
  // 18 Dec: this account has a disclosure as well as the two Commerce links.
  const hasAssistantMenu = accountId === '2000290'

  const groups: NavGroup[] = [
    {
      id: 'dashboard',
      title: 'Dashboard',
      icon: 'layout-dashboard',
      singleRoute: a('/dashboard'),
      // With one dashboard the row stays a plain link to it.
      items: dashboards.length > 1 ? dashboards.map((d) => ({ title: d.label, route: a(`/dashboard?tab=${d.key}`) })) : [],
    },
    {
      title: 'Analytics',
      icon: 'line-chart',
      dividerAfter: true,
      items: [
        { title: 'Monthly Totals', route: c('/reports/monthly-totals') },
        { title: 'Sales by Order', route: c('/reports/sales-by-order') },
        { title: 'Dispatched Orders', route: c('/reports/dispatched-orders') },
        { title: 'Sales Summary', route: c('/reports/sales-summary') },
        { title: 'eRFM Report', route: a('/erfm_report') },
        { title: 'Campaign Reports', route: a('/reports') },
        { title: 'Recurring Campaign Reports', route: a('/reports/recurring_campaign_report') },
        { title: 'A/B Campaign Reports', route: a('/ab_reports') },
        { title: 'Test Campaign Reports', route: a('/reports/test_reports') },
        { title: 'Journey Reports', route: a('/reports/journeys') },
        { title: 'Custom Reports', route: a('/analytics/custom_reports') },
        { title: 'Transactional Email Reports', route: a('/transactional_campaigns/reports') },
        { title: 'Log Inspector', route: a('/get_logs') },
      ],
    },
    {
      title: 'CDP',
      icon: 'users',
      items: [
        { title: 'All Contacts', route: a('/contacts') },
        { title: 'Contact Lists', route: a('/lists') },
        { title: 'Segments', route: a('/segments') },
        { title: 'Contact Fields', route: a('/custom_fields') },
        { title: 'Contact Tags', route: a('/tags') },
        { title: 'Secure Lists', route: a('/secure_lists') },
      ],
    },
    {
      title: 'Products',
      icon: 'package',
      dividerAfter: true,
      items: [
        { title: 'Product Recommendations', route: a('/product_recommendations') },
        { title: 'Products', route: c('/products') },
        { title: 'Price Lists', route: c('/price-lists') },
        { title: 'Product Tax Category', route: c('/products/tax-categories') },
        { title: 'Collections', route: c('/products/collections') },
        { title: 'Inventory', route: c('/inventory') },
        { title: 'Reservations', route: c('/inventory/reservations') },
      ],
    },
    {
      title: 'Marketing',
      icon: 'megaphone',
      items: [
        {
          isSubGroup: true,
          items: [
            { title: 'Email Campaigns', route: a('/campaigns') },
            { title: 'Text Campaigns', route: a('/sms_campaigns') },
            { title: 'Transactional Email', route: a('/transactional_campaigns') },
            { title: 'Transactional SMS', route: a('/transactional_sms_campaigns') },
            { title: 'Campaign Tags', route: a('/ctags') },
          ],
        },
        {
          isSubGroup: true,
          items: [
            { title: 'Acquisition Forms', route: a('/acquisition/forms') },
            { title: 'Landing Pages', route: a('/landing_pages') },
            { title: 'Lead Ads', route: a('/social_leads') },
          ],
        },
        {
          isSubGroup: true,
          items: [
            { title: 'Journeys', route: a('/journeys') },
            { title: 'Data Journeys', route: a('/data_journeys') },
          ],
        },
        {
          isSubGroup: true,
          items: [
            { title: 'Email Content', route: a('/contents') },
            { title: 'Dynamic Content', route: a('/dynamic_contents') },
            { title: 'Image Library', route: a('/folders') },
            { title: 'Footer Management', route: a('/footers') },
            { title: 'Optimise on Open', route: a('/image_groups') },
            { title: 'Content Feeds', route: a('/content_feeds') },
            { title: 'Coupon Banks', route: a('/coupon_banks') },
            { title: 'Preference Management', route: a('/preference_pages') },
          ],
        },
      ],
    },
    {
      title: 'Commerce',
      icon: 'shopping-cart',
      items: [
        {
          isSubGroup: true,
          items: [
            { title: 'Sales Orders', route: c('/orders') },
            { title: 'Draft Orders', route: c('/orders/draft') },
            { title: 'Returns', route: c('/orders/returns') },
            { title: 'Fulfillment', route: c('/fulfillment') },
          ],
        },
        {
          isSubGroup: true,
          items: [
            { title: 'Promotions', route: c('/promotions') },
            { title: 'Gift Cards', route: c('/gift-cards') },
            { title: 'Sales Channels', route: c('/sales-channel') },
          ],
        },
      ],
    },
    // An account with Merchandising Cloud (live account 2000290, read 17 Dec 2026): the item opens the
    // store selection. Without it, live shows the upsell page at /preview/Merchandising, which stays built.
    { title: 'Merchandising (Unified)', icon: 'shapes', singleRoute: cur(`/merchandise/${accountId}/stores`), items: [] },
    {
      title: 'Retail',
      icon: 'store',
      items: [
        {
          isSubGroup: true,
          items: [
            { title: 'Sales Orders', route: c('/orders') },
            { title: 'Draft Orders', route: c('/orders/draft') },
            { title: 'Fulfillment', route: c('/fulfillment') },
          ],
        },
        {
          isSubGroup: true,
          items: [
            { title: 'Promotions', route: c('/promotions') },
            { title: 'Custom Gift Cards', route: c('/gift-cards') },
            { title: 'Purchasable Gift Cards', route: c('/gift-cards/Purchasable') },
          ],
        },
        { title: 'Payments', route: c('/retail/payments') },
        { title: 'Locations', route: c('/retail/locations') },
        { title: 'Registers', route: c('/retail/registers') },
        { title: 'Staff', route: c('/retail/associates') },
        { title: 'Receipt Templates', route: c('/retail/receipt-templates') },
      ],
    },
    { title: 'Service', icon: 'headset', dividerAfter: true, items: [{ title: 'Tickets', route: s('/tickets') }] },
    // Live shows it to someone with access to a Neto store (read 30 Dec 2026): it opens the store selection.
    { id: 'neto', title: 'Neto', icon: 'shopping-bag', singleRoute: cur('/neto/dashboard'), dividerAfter: true, items: [] },
    {
      title: 'DaVinci AI', icon: 'sparkles', badge: 'NEW',
      items: hasAssistantMenu ? [
        { title: 'Ask DaVinci', route: cur('/davinci/chat') },
        { title: 'Chatbots', route: cur('/davinci/chatbots') },
      ] : [],
    },
    { id: 'davinci-dashboard', title: 'Dashboard', icon: 'chart-column-big', singleRoute: c('/davinci/dashboard'), items: [] },
    { title: 'Conversations', icon: 'message-square-text', singleRoute: c('/davinci'), dividerAfter: hasAssistantMenu, items: [] },
    // Keep the owner's 17 Dec target mounting for the earlier account.
    ...(hasAssistantMenu ? [] : [{ title: 'Chatbots', icon: 'bot', singleRoute: a('/chatbot'), dividerAfter: true, items: [] }]),
    { title: 'Apps', icon: 'puzzle', singleRoute: a('/integrations'), items: [] },
  ]

  return {
    groups,
    homeRoute: a('/dashboard'),
    progress: { label: 'Get Started', done: 7, total: 16, route: a('/onboarding') },
  }
}
