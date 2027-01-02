import { createRouter, createWebHistory, START_LOCATION, type RouteLocationNormalized, type RouteRecordRaw } from 'vue-router'
import { useAccountsStore, type SubscriptionKey } from '@/stores/useAccounts'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { trialLabRoutes } from '@/views/TrialLab/trialLabRoutes'
import { currentRoutes } from '@/current/routes'
import { PORTAL_ROUTE, enterPortal } from '@/partners/menu'
import { setPageTitle, titleFromRouteName } from '@/composables/usePageTitle'
import { usePlgStore } from '@/stores/usePlg'
import { useUserProfile } from '@/stores/useUserProfile'
import { useDemoTourStore } from '@/stores/useDemoTour'
import { metaAccess } from './access'
import { tourFromQuery } from '@/tour/tour'
import { markDashboardTipSeen } from '@/visitor/dashboardTip'
import { notePane, scrollBehavior } from './scroll'
import { countPages } from './pageKey'

declare module 'vue-router' {
  interface RouteMeta {
    fullPage?: boolean
    /** The replica of the current live app (src/current/): its own shell, no sandbox gate, tour or Da Vinci drawer. */
    currentApp?: boolean
    /** The partner portal and its public and Maropost sides (src/partners/): frames of their own, no merchant account, tour or Da Vinci drawer. */
    partnerPortal?: boolean
    /** A shopper-facing page (a store's storefront): no admin surface, the Da Vinci drawer included, shows on it. */
    shopper?: boolean
    /** Builder/wizard chrome: real AppBar + rail-collapsed sidebar + rounded content frame. */
    builderShell?: boolean
    flush?: boolean
    /** The page follows its address itself: it is kept when another record or account is opened on it (see pageKey.ts). */
    samePage?: boolean
    railShell?: boolean
    storeEditor?: boolean
    merchandisingShell?: boolean
    merchScope?: 'search' | 'collections'
    requires?: SubscriptionKey
    /** Passes when the account holds ANY of these — for surfaces shared by more than one cloud. */
    requiresAny?: SubscriptionKey[]
    /** The clouds this page belongs to: closed once the account's trial has ended and its plan holds none of them (see access.ts). */
    clouds?: SubscriptionKey[]
    /** Sales Orders rendered as the retail transactions log (POS-only, retail columns). */
    posMode?: boolean
    /** Templates gallery: the child hosts a standalone wizard/builder shell, so the layout drops its content padding. */
    templateFill?: boolean
    /** Trial Lab prototype: full-page lab shell that also keeps the copilot drawer closed. */
    trialLab?: boolean
    /** Trial journey plumbing — see src/views/TrialLab/trialLabRoutes.ts. */
    trialFamily?: 'lab' | 'signup'
    trialBase?: string
    trialVariant?: string
    trialStage?: string
  }
}

/** Web-store-only surfaces: storefronts, themes, merchandising, recommendations. */
const commerceGate = { requires: 'commerce' as const }
/** POS-only surfaces: registers, staff, hardware, payments, receipts. */
const retailGate = { requires: 'retail' as const }
/**
 * The shared commerce backbone. Retail Cloud (MRC) and Commerce Cloud (MCC) sell
 * the same orders / products / inventory / promotions / contacts features, so
 * these surfaces open for either subscription.
 */
const sharedCommerceGate = { requiresAny: ['commerce', 'retail'] as SubscriptionKey[] }

/** The pages of a cloud that close when a signed-up account's trial ends without buying it. */
const pagesOf = (clouds: SubscriptionKey[], pages: RouteRecordRaw[]): RouteRecordRaw[] =>
  pages.map((page) => ({ ...page, meta: { ...page.meta, clouds } }))

const routes: RouteRecordRaw[] = [
  // 1. Dashboard
  { path: '/accounts/:accountId/get-started', name: 'GetStarted', component: () => import('@/views/GetStarted.vue') },
  { path: '/accounts/:accountId/dashboards', name: 'DashboardsList', component: () => import('@/views/Dashboards/DashboardsList.vue') },
  { path: '/accounts/:accountId/dashboard', name: 'Dashboard', component: () => import('@/views/DashboardView.vue'), meta: { samePage: true } },
  { path: '/accounts/:accountId/dashboard/:dashboardId', name: 'DashboardDetail', component: () => import('@/views/DashboardView.vue'), meta: { samePage: true } },
  { path: '/accounts/:accountId/dashboard/:dashboardId/widgets/new', name: 'WidgetBuilder', component: () => import('@/views/Dashboards/WidgetBuilder.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/dashboard/:dashboardId/widgets/:widgetId', name: 'WidgetBuilderEdit', component: () => import('@/views/Dashboards/WidgetBuilder.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/analytics/live_view', name: 'LiveView', component: () => import('@/views/Analytics/LiveView.vue') },
  
  // 2. Analytics (Reports)
  { path: '/accounts/:accountId/analytics/monthly_totals', name: 'MonthlyTotals', component: () => import('@/views/Analytics/MonthlyTotals.vue') },
  { path: '/accounts/:accountId/analytics/orders', name: 'OrdersReport', component: () => import('@/views/Analytics/OrdersReport.vue') },
  { path: '/accounts/:accountId/analytics/dispatched_orders', name: 'DispatchedOrders', component: () => import('@/views/Analytics/DispatchedOrders.vue') },
  { path: '/accounts/:accountId/analytics/sales_summary', name: 'SalesSummary', component: () => import('@/views/Analytics/SalesSummary.vue') },
  { path: '/accounts/:accountId/analytics/refunds', name: 'RefundsReport', component: () => import('@/views/Analytics/RefundsReport.vue') },
  { path: '/accounts/:accountId/analytics/profit', name: 'ProfitReport', component: () => import('@/views/Analytics/ProfitReport.vue') },
  { path: '/accounts/:accountId/erfm_report', name: 'ERFMReport', component: () => import('@/views/Analytics/ERFMReport.vue') },
  { path: '/accounts/:accountId/reports', name: 'CampaignReports', component: () => import('@/views/Analytics/CampaignReports.vue') },
  // Production paths (UAT parity — docs/rebuild/content-reporting); the old
  // /analytics/* paths redirect so existing links keep working.
  { path: '/accounts/:accountId/reports/recurring_campaign_report', name: 'RecurringCampaignReports', component: () => import('@/views/Analytics/RecurringCampaignReports.vue') },
  { path: '/accounts/:accountId/analytics/recurring_campaign_reports', redirect: (to) => ({ name: 'RecurringCampaignReports', params: to.params }) },
  { path: '/accounts/:accountId/ab_reports', name: 'ABCampaignReports', component: () => import('@/views/Analytics/ABCampaignReports.vue') },
  { path: '/accounts/:accountId/analytics/ab_campaign_reports', redirect: (to) => ({ name: 'ABCampaignReports', params: to.params }) },
  { path: '/accounts/:accountId/campaigns/:id/ab_report', name: 'ABCampaignReportDetail', component: () => import('@/views/Analytics/ABCampaignReportDetail.vue') },
  { path: '/accounts/:accountId/analytics/test_campaign_reports', name: 'TestCampaignReports', component: () => import('@/views/Analytics/TestCampaignReports.vue') },
  { path: '/accounts/:accountId/analytics/website_reports', name: 'WebsiteReports', component: () => import('@/views/Analytics/WebsiteReports.vue') },
  { path: '/accounts/:accountId/analytics/journey_reports', name: 'JourneyReports', component: () => import('@/views/Analytics/JourneyReports.vue') },
  { path: '/accounts/:accountId/analytics/custom_reports', name: 'CustomReports', component: () => import('@/views/Analytics/CustomReports.vue') },
  { path: '/accounts/:accountId/analytics/custom_reports/new', name: 'CreateCustomReport', component: () => import('@/views/Analytics/CreateCustomReport.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/analytics/custom_reports/new/:type', name: 'CreateCustomReportWizard', component: () => import('@/views/Analytics/CreateCustomReportWizard.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/analytics/transactional_reports', name: 'TransactionalReports', component: () => import('@/views/Analytics/TransactionalReports.vue') },
  { path: '/accounts/:accountId/analytics/log_inspector', name: 'LogInspector', component: () => import('@/views/Analytics/LogInspector.vue') },

  // 3. Contacts (Audience)
  { path: '/accounts/:accountId/contacts', name: 'AllContacts', component: () => import('@/views/Contacts/AllContacts.vue') },
  // Must precede /contacts/:id, or :id swallows "new".
  { path: '/accounts/:accountId/contacts/new', name: 'CreateContact', component: () => import('@/views/Contacts/CreateContact.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/contacts/:id', name: 'ContactDetail', component: () => import('@/views/Contacts/ContactDetail.vue') },
  { path: '/accounts/:accountId/lists', name: 'ContactLists', component: () => import('@/views/Contacts/ContactLists.vue') },
  // Must precede /lists/:id, or :id swallows "new".
  { path: '/accounts/:accountId/lists/new', name: 'CreateList', component: () => import('@/views/Contacts/CreateList.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/lists/:id/edit', name: 'EditList', component: () => import('@/views/Contacts/CreateList.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/segments', name: 'Segments', component: () => import('@/views/Contacts/Segments.vue') },
  { path: '/accounts/:accountId/segments/types', name: 'SegmentBuilderChooser', component: () => import('@/views/Contacts/SegmentBuilderChooser.vue') },
  { path: '/accounts/:accountId/segments/next-gen', name: 'CreateSegmentNextGen', component: () => import('@/views/Contacts/CreateSegmentNextGen.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/segments/:segmentId(\\d+)/edit', name: 'EditSegment', component: () => import('@/views/Contacts/CreateSegmentNextGen.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/contact_fields', name: 'ContactFields', component: () => import('@/views/Contacts/ContactFields.vue') },
  { path: '/accounts/:accountId/tags', name: 'ContactTags', component: () => import('@/views/Contacts/ContactTags.vue') },
  { path: '/accounts/:accountId/relational_tables', name: 'RelationalTables', component: () => import('@/views/Contacts/RelationalTables.vue') },
  { path: '/accounts/:accountId/sql_queries', name: 'SQLQueries', component: () => import('@/views/Contacts/SQLQueries.vue') },
  { path: '/accounts/:accountId/secure_lists', name: 'SecureLists', component: () => import('@/views/Contacts/SecureLists.vue') },
  { path: '/accounts/:accountId/web_tracking', name: 'WebTracking', component: () => import('@/views/Contacts/WebTracking.vue') },
  // Business account applications businesses send from a store's storefront: the queue, and one application.
  { path: '/accounts/:accountId/wholesale_applications', name: 'WholesaleApplications', component: () => import('@/views/Contacts/WholesaleApplications.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/wholesale_applications/:id', name: 'WholesaleApplicationDetail', component: () => import('@/views/Contacts/WholesaleApplicationDetail.vue'), meta: commerceGate },
  // Quotes companies ask for, orders they email, and the store's own fields on both.
  { path: '/accounts/:accountId/b2b/quotes', name: 'Quotes', component: () => import('@/views/Commerce/Quotes.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/b2b/quotes/:channelId/:number', name: 'QuoteDetail', component: () => import('@/views/Commerce/QuoteDetail.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/b2b/emailed-orders', name: 'EmailedOrders', component: () => import('@/views/Commerce/EmailedOrders.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/b2b/emailed-orders/:channelId/:id', name: 'EmailedOrder', component: () => import('@/views/Commerce/EmailedOrder.vue'), meta: commerceGate },
  // What companies owe, and how a store handles the money side of business accounts.
  { path: '/accounts/:accountId/b2b/statements', name: 'Statements', component: () => import('@/views/Commerce/Statements.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/b2b/statements/:companyId', name: 'Statement', component: () => import('@/views/Commerce/Statement.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/b2b/settings', name: 'B2BSettings', component: () => import('@/views/Commerce/B2BSettings.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/b2b/settings/ways-to-pay', name: 'WaysToPay', component: () => import('@/views/Commerce/WaysToPay.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/b2b/settings/credit', name: 'CreditPolicy', component: () => import('@/views/Commerce/CreditPolicy.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/b2b/settings/reminders', name: 'PaymentReminders', component: () => import('@/views/Commerce/PaymentReminders.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/b2b/settings/deposits', name: 'Deposits', component: () => import('@/views/Commerce/Deposits.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/b2b/settings/accounting', name: 'AccountingBooks', component: () => import('@/views/Commerce/AccountingBooks.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/b2b/custom-fields', name: 'CustomFields', component: () => import('@/views/Commerce/CustomFields.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/b2b/invoices', name: 'TradeInvoices', component: () => import('@/views/Commerce/TradeInvoices.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/companies', name: 'Companies', component: () => import('@/views/Contacts/Companies.vue'), meta: commerceGate },
  { path: '/accounts/:accountId/companies/import', name: 'CompanyImport', component: () => import('@/views/Contacts/CompanyImport.vue'), meta: { ...commerceGate, builderShell: true } },
  { path: '/accounts/:accountId/companies/:id', name: 'CompanyDetail', component: () => import('@/views/Contacts/CompanyDetail.vue'), meta: commerceGate },

  // Commerce Cloud landing (shown when active account is not subscribed to commerce)
  { path: '/accounts/:accountId/commerce-cloud', name: 'CommerceCloudLanding', component: () => import('@/views/Commerce/CommerceCloudLanding.vue') },

  // 4. Products
  { path: '/commerce/:accountId/product_recommendations', name: 'ProductRecommendations', component: () => import('@/views/Products/ProductRecommendations.vue'), meta: commerceGate },
  { path: '/commerce/:accountId/product_recommendations/product_feeds', name: 'ProductFeeds', component: () => import('@/views/Products/ProductRecommendations.vue'), meta: commerceGate },
  { path: '/commerce/:accountId/product_recommendations/product_feed_templates', name: 'ProductFeedTemplates', component: () => import('@/views/Products/ProductRecommendations.vue'), meta: commerceGate },
  { path: '/commerce/:accountId/product_recommendations/product_feed_templates/new', name: 'ProductFeedTemplateNew', component: () => import('@/views/Products/FeedTemplateEditor.vue'), meta: commerceGate },
  { path: '/commerce/:accountId/product_recommendations/product_feed_templates/:templateId', name: 'ProductFeedTemplateEdit', component: () => import('@/views/Products/FeedTemplateEditor.vue'), meta: commerceGate },
  { path: '/commerce/:accountId/products', name: 'Products', component: () => import('@/views/Products/ProductsList.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/products/new', name: 'ProductNew', component: () => import('@/views/Products/ProductWizard.vue'), meta: { ...sharedCommerceGate, builderShell: true } },
  { path: '/commerce/:accountId/products/kits/new', name: 'ProductKitNew', component: () => import('@/views/Products/KitWizard.vue'), meta: { ...sharedCommerceGate, builderShell: true } },
  { path: '/commerce/:accountId/products/import/new/csv', name: 'ProductImportCsv', component: () => import('@/views/Products/ProductImportWizard.vue'), meta: { ...sharedCommerceGate, builderShell: true } },
  { path: '/commerce/:accountId/products/import/new/ftp', redirect: (to) => ({ name: 'ProductImportCsv', params: { accountId: to.params.accountId } }) },
  { path: '/commerce/:accountId/products/import', name: 'ProductImportLogs', component: () => import('@/views/Products/ProductImportLogs.vue'), meta: sharedCommerceGate },
  // Editing is a single page (UAT splits create/edit); the wizard stays reachable
  // for reworking options/variants on an existing product.
  { path: '/commerce/:accountId/products/:productId/edit', name: 'ProductEdit', component: () => import('@/views/Products/ProductEditor.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/products/:productId/edit/wizard', name: 'ProductEditWizard', component: () => import('@/views/Products/ProductWizard.vue'), meta: { ...sharedCommerceGate, builderShell: true } },
  { path: '/commerce/:accountId/product_tax_category', name: 'ProductTaxCategory', component: () => import('@/views/Products/TaxCategories.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/products/collections', name: 'Collections', component: () => import('@/views/Products/Collections.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/products/collections/new', name: 'CollectionNew', component: () => import('@/views/Products/CollectionEditor.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/products/collections/:collectionId', name: 'CollectionEdit', component: () => import('@/views/Products/CollectionEditor.vue'), meta: sharedCommerceGate },
  // The measurements a product's size guide shows; query: store (a sales channel id) to open on one store's charts.
  { path: '/commerce/:accountId/products/size_charts', name: 'SizeCharts', component: () => import('@/views/Products/SizeCharts.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/inventory', name: 'Inventory', component: () => import('@/views/Products/Inventory.vue'), meta: sharedCommerceGate },
  // Price lists and reservations sit on their UAT paths; the previous sandbox
  // paths redirect so older links and bookmarks keep working.
  { path: '/commerce/:accountId/price-lists', name: 'PriceLists', component: () => import('@/views/Products/PriceLists.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/product-access', name: 'ProductAccess', component: () => import('@/views/Products/ProductAccess.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/product-access/new', name: 'ProductAccessNew', component: () => import('@/views/Products/ProductAccessEditor.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/product-access/:channelId/:ruleId', name: 'ProductAccessEdit', component: () => import('@/views/Products/ProductAccessEditor.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/price-lists/new', name: 'PriceListNew', component: () => import('@/views/Products/PriceListEditor.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/price-lists/:priceListId', name: 'PriceListEdit', component: () => import('@/views/Products/PriceListEditor.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/products/price-lists', redirect: (to) => `/commerce/${to.params.accountId}/price-lists` },
  { path: '/commerce/:accountId/inventory/reservations', name: 'Reservations', component: () => import('@/views/Products/Reservations.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/products/reservations', redirect: (to) => `/commerce/${to.params.accountId}/inventory/reservations` },

  // 5. Commerce
  { path: '/commerce/:accountId/orders', name: 'SalesOrders', component: () => import('@/views/Commerce/SalesOrders.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/orders/drafts', name: 'DraftOrders', component: () => import('@/views/Commerce/DraftOrders.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/orders/drafts/new', name: 'CreateDraftOrder', component: () => import('@/views/Commerce/CreateDraftOrder.vue'), meta: { ...sharedCommerceGate, builderShell: true } },
  { path: '/commerce/:accountId/orders/drafts/:draftId(\\d+)', name: 'EditDraftOrder', component: () => import('@/views/Commerce/CreateDraftOrder.vue'), meta: { ...sharedCommerceGate, builderShell: true } },
  // An order staff take for a company, at its own prices; and a draft of one.
  { path: '/commerce/:accountId/orders/company', name: 'CompanyOrder', component: () => import('@/views/Commerce/CompanyOrder.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/orders/company/:draftId(\\d+)', name: 'EditCompanyOrder', component: () => import('@/views/Commerce/CompanyOrder.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/orders/:orderId(\\d+)', name: 'OrderDetail', component: () => import('@/views/Commerce/OrderDetail.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/subscriptions/plans', name: 'SubscriptionPlans', component: () => import('@/views/Commerce/SubscriptionPlans.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/subscriptions/plans/new', name: 'SubscriptionPlanNew', component: () => import('@/views/Commerce/SubscriptionPlanEditor.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/subscriptions/plans/:planId', name: 'SubscriptionPlanEdit', component: () => import('@/views/Commerce/SubscriptionPlanEditor.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/subscriptions/subscribers', name: 'Subscribers', component: () => import('@/views/Commerce/Subscribers.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/subscriptions/subscribers/:subscriptionId', name: 'SubscriptionDetail', component: () => import('@/views/Commerce/SubscriptionDetail.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/subscriptions/settings', name: 'SubscriptionSettings', component: () => import('@/views/Commerce/SubscriptionSettings.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/subscriptions', redirect: (to) => `/commerce/${to.params.accountId}/subscriptions/subscribers` },
  { path: '/commerce/:accountId/fulfillments', name: 'Fulfillments', component: () => import('@/views/Commerce/Fulfillments.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/fulfillments/:fulfillmentId(\\d+)', name: 'FulfillmentDetail', component: () => import('@/views/Commerce/FulfillmentDetail.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/coupons', name: 'Coupons', component: () => import('@/views/Commerce/Coupons.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/promotions', name: 'Promotions', component: () => import('@/views/Commerce/Coupons.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/promotions/new', name: 'CreatePromotion', component: () => import('@/views/Commerce/CreatePromotion.vue'), meta: { ...sharedCommerceGate, builderShell: true } },
  { path: '/commerce/:accountId/promotions/:promoId/edit', name: 'EditPromotion', component: () => import('@/views/Commerce/CreatePromotion.vue'), meta: { ...sharedCommerceGate, builderShell: true } },
  { path: '/commerce/:accountId/custom_gift_cards', name: 'CustomGiftCards', component: () => import('@/views/Commerce/CustomGiftCards.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/purchasable_gift_cards', name: 'PurchasableGiftCards', component: () => import('@/views/Commerce/PurchasableGiftCards.vue'), meta: sharedCommerceGate },
  { path: '/commerce/:accountId/sales_channels', name: 'StoreSetup', redirect: to => ({ name: 'SalesChannels', params: { accountId: to.params.accountId } }), meta: sharedCommerceGate },

  // 5.5 Merchandise (MerchCloud)
  // Global entry: select an online channel before entering the workspace.
  { path: '/commerce/:accountId/merchandising', name: 'MerchandisingHome', component: () => import('@/views/Merchandising/MerchandisingChannelSelector.vue'), meta: commerceGate },
  // Canonical channel-scoped workspace. Existing merchandising views are reused
  // inside this shell while their data ownership is migrated in later slices.
  {
    path: '/accounts/:accountId/sales_channels/:channelId/merchandising',
    component: () => import('@/views/Merchandising/MerchandisingLayout.vue'),
    meta: { ...commerceGate, merchandisingShell: true },
    children: [
      { path: '', name: 'MerchandisingChannelOverview', component: () => import('@/views/Merchandising/MerchandisingChannelOverview.vue') },
      // Search tools (Findify parity, A12)
      { path: 'search/preview', name: 'MerchandisingChannelSearchPreview', component: () => import('@/views/Merchandising/SearchPreview.vue') },
      // Pinning, rules and promo cards are the tabs of one page; their old addresses open the tab.
      { path: 'search/default-merchandising', name: 'MerchandisingChannelSearchDefaults', component: () => import('@/views/Merchandising/DefaultMerchandising.vue'), meta: { merchScope: 'search' } },
      { path: 'search/pinning', name: 'MerchandisingChannelSearchPinning', redirect: to => ({ name: 'MerchandisingChannelSearchDefaults', params: to.params, query: { tab: 'pinning' } }) },
      { path: 'search/pinning/:pinId', name: 'MerchandisingChannelSearchPinEdit', component: () => import('@/views/Merchandising/SearchPinningEditor.vue') },
      { path: 'search/rules', name: 'MerchandisingChannelSearchRules', redirect: to => ({ name: 'MerchandisingChannelSearchDefaults', params: to.params, query: { tab: 'rules' } }) },
      // Promo cards are a tab of Default merchandising and keep their own page and menu item too.
      { path: 'search/promo-cards', name: 'MerchandisingChannelSearchPromos', component: () => import('@/views/Merchandising/MerchPromoCards.vue'), meta: { merchScope: 'search' } },
      { path: 'search/blacklisting', name: 'MerchandisingChannelBlacklisting', component: () => import('@/views/Merchandising/SearchBlacklisting.vue') },
      { path: 'search/synonyms', name: 'MerchandisingChannelSynonyms', component: () => import('@/views/Merchandising/Synonyms.vue') },
      { path: 'search/redirects', name: 'MerchandisingChannelRedirects', component: () => import('@/views/Merchandising/PageRedirects.vue') },
      { path: 'search/content', name: 'MerchandisingChannelContent', component: () => import('@/views/Merchandising/SearchContent.vue') },
      // Smart Collections
      { path: 'smart-collections/collections', name: 'MerchandisingChannelCollections', component: () => import('@/views/Merchandising/Collections.vue') },
      { path: 'smart-collections/collections/:collectionId', name: 'MerchandisingChannelCollectionEdit', component: () => import('@/views/Merchandising/CollectionEditor.vue') },
      { path: 'smart-collections/default-merchandising', name: 'MerchandisingChannelDefaults', component: () => import('@/views/Merchandising/DefaultMerchandising.vue'), meta: { merchScope: 'collections' } },
      { path: 'smart-collections/default-merchandising/pinning/:ruleId', name: 'MerchandisingChannelPinning', component: () => import('@/views/Merchandising/PinningEditor.vue') },
      { path: 'smart-collections/default-merchandising/rules/:ruleId', name: 'MerchandisingChannelRuleEdit', component: () => import('@/views/Merchandising/RuleEditor.vue') },
      { path: 'smart-collections/promo-cards', name: 'MerchandisingChannelCollectionPromos', component: () => import('@/views/Merchandising/MerchPromoCards.vue'), meta: { merchScope: 'collections' } },
      { path: 'smart-collections/campaigns', name: 'MerchandisingChannelCampaigns', component: () => import('@/views/Merchandising/CollectionCampaigns.vue') },
      { path: 'smart-collections/campaigns/:campaignId', name: 'MerchandisingChannelCampaignEdit', component: () => import('@/views/Merchandising/CollectionCampaignEditor.vue') },
      // Recommendations
      { path: 'recommendations/:engineId', name: 'MerchandisingChannelEngineEdit', component: () => import('@/views/Merchandising/EngineEditor.vue'), meta: { wizardFlush: true } },
      { path: 'recommendations', name: 'MerchandisingChannelRecommendations', component: () => import('@/views/Merchandising/RecommendationEngines.vue') },
      // The reports are tabs of the Overview; the old Analytics addresses open the tab.
      { path: 'analytics', name: 'MerchandisingChannelAnalytics', redirect: to => ({ name: 'MerchandisingChannelOverview', params: to.params }) },
      { path: 'analytics/search', name: 'MerchandisingChannelAnalyticsSearch', redirect: to => ({ name: 'MerchandisingChannelOverview', params: to.params, query: { tab: 'search' } }) },
      { path: 'analytics/collections', name: 'MerchandisingChannelAnalyticsCollections', redirect: to => ({ name: 'MerchandisingChannelOverview', params: to.params, query: { tab: 'collections' } }) },
      { path: 'analytics/recommendations', name: 'MerchandisingChannelAnalyticsRecommendations', redirect: to => ({ name: 'MerchandisingChannelOverview', params: to.params, query: { tab: 'recommendations' } }) },
      // Settings
      { path: 'setup/data-preview', name: 'MerchandisingChannelDataPreview', component: () => import('@/views/Merchandising/MerchDataPreview.vue') },
      { path: 'setup', name: 'MerchandisingChannelSetup', component: () => import('@/views/Merchandising/MerchandisingChannelSetup.vue') },
      { path: 'setup/product-sync', name: 'MerchandisingChannelProductSync', component: () => import('@/views/Merchandising/MerchProductSync.vue') },
      { path: 'setup/fields', name: 'MerchandisingChannelFields', component: () => import('@/views/Merchandising/FieldTransformations.vue') },
      { path: 'setup/filters', name: 'MerchandisingChannelFilters', component: () => import('@/views/Merchandising/MerchFilters.vue') },
      { path: 'setup/colour-mapping', name: 'MerchandisingChannelColorMapping', component: () => import('@/views/Merchandising/MerchColorMapping.vue') },
      { path: ':pathMatch(.*)*', redirect: { name: 'MerchandisingChannelOverview' } },
    ],
  },
  // Compatibility redirects keep old bookmarks safe but require a channel
  // selection before opening a section.
  { path: '/commerce/:accountId/merchandising/:pathMatch(.*)*', redirect: to => ({ name: 'MerchandisingHome', params: { accountId: to.params.accountId } }), meta: commerceGate },

  // 5.6 Retail — POS operations workspace (rail shell). Catalog, stock and
  // pricing links inside the rail point at the shared Products surfaces.
  {
    path: '/commerce/:accountId/retail',
    component: () => import('@/views/Retail/RetailLayout.vue'),
    meta: { ...retailGate, railShell: true },
    children: [
      { path: '',             name: 'RetailHome',          component: () => import('@/views/Retail/RetailHome.vue') },
      // The retail transactions log IS the orders list, scoped to in-store sales.
      { path: 'transactions', name: 'RetailTransactions',  component: () => import('@/views/Commerce/SalesOrders.vue') },
      { path: 'registers',    name: 'RetailRegisters',     component: () => import('@/views/Retail/Registers.vue') },
      { path: 'staff',        name: 'RetailStaff',         component: () => import('@/views/Retail/Staff.vue') },
      { path: 'hardware',     redirect: (to) => ({ name: 'RetailRegisters', params: { accountId: to.params.accountId } }) },
      { path: 'payments',     name: 'RetailPayments',      component: () => import('@/views/Retail/Payments.vue') },
      { path: 'receipts',     name: 'RetailReceipts',      component: () => import('@/views/Retail/Receipts.vue') },
      { path: 'settings',     redirect: (to) => ({ name: 'RetailPayments', params: { accountId: to.params.accountId } }) },
    ],
  },
  // Receipt designer: a builder, so it sits outside the rail shell like the landing-page editor.
  { path: '/commerce/:accountId/retail/receipts/:templateId/design', name: 'RetailReceiptDesigner', component: () => import('@/views/Retail/ReceiptDesigner.vue'), meta: { ...retailGate, builderShell: true } },
  // Full-screen POS device mock stays outside the rail shell.
  { path: '/commerce/:accountId/retail/pos-preview', name: 'RetailPosPreview', component: () => import('@/views/Retail/PosPreview.vue'), meta: { ...retailGate, fullPage: true } },
  // Locations live with the POS sales channel that owns them; resolve the
  // channel at navigation time rather than assuming a fixed id.
  {
    path: '/commerce/:accountId/retail/locations',
    name: 'RetailLocations',
    redirect: (to) => {
      const accountId = String(to.params.accountId)
      const channel = useSalesChannelsStore().getDefaultOfflineStore(accountId)
      return channel
        ? { name: 'SalesChannelLocations', params: { accountId, channelId: channel.id } }
        : { name: 'SalesChannels', params: { accountId } }
    },
    meta: retailGate,
  },
  { path: '/commerce/:accountId/retail/associates', redirect: (to) => ({ name: 'RetailStaff', params: { accountId: to.params.accountId } }) },
  // Catalog, stock and pricing are shared with Commerce — send the old retail
  // URLs to the surfaces that now own them.
  { path: '/commerce/:accountId/retail/stock', redirect: (to) => ({ name: 'Inventory', params: { accountId: to.params.accountId }, query: { view: 'locations' } }) },
  { path: '/commerce/:accountId/retail/inventory', redirect: (to) => ({ name: 'Inventory', params: { accountId: to.params.accountId }, query: { view: 'imports' } }) },
  { path: '/commerce/:accountId/retail/pricing', redirect: (to) => ({ name: 'PriceLists', params: { accountId: to.params.accountId } }) },

  // 5.7 Sales Channels
  { path: '/accounts/:accountId/sales_channels', name: 'SalesChannels', component: () => import('@/views/SalesChannels/SalesChannelsList.vue'), meta: sharedCommerceGate },
  { path: '/accounts/:accountId/sales_channels/new', name: 'CreateSalesChannel', component: () => import('@/views/SalesChannels/CreateSalesChannel.vue'), meta: { ...sharedCommerceGate, builderShell: true } },
  // Cresco's own pages (Marketplace Maximizer), simulated: the merchant signs in to a marketplace and maps the catalogue there, then comes back.
  { path: '/accounts/:accountId/partners/cresco/connect', name: 'CrescoConnect', component: () => import('@/views/Partners/CrescoConnect.vue'), meta: { ...commerceGate, fullPage: true } },
  { path: '/accounts/:accountId/sales_channels/:channelId/locations', name: 'SalesChannelLocations', component: () => import('@/views/SalesChannels/SalesChannelLocations.vue'), meta: sharedCommerceGate },
  { path: '/accounts/:accountId/sales_channels/:channelId/locations/:locationId', name: 'SalesChannelLocationDetail', component: () => import('@/views/SalesChannels/SalesChannelLocationDetail.vue'), meta: sharedCommerceGate },
  { path: '/accounts/:accountId/sales_channels/:channelId/theme', name: 'StoreThemeBuilder', component: () => import('@/views/SalesChannels/StoreThemeBuilder.vue'), meta: { ...commerceGate, builderShell: true } },
  { path: '/accounts/:accountId/sales_channels/:channelId/theme/code', name: 'StoreThemeCode', component: () => import('@/views/SalesChannels/StoreThemeCode.vue'), meta: { ...commerceGate, builderShell: true } },
  // The store's checkout builder (UAT's /stores/:id/checkout-builder): layers, a live preview of the checkout, Publish.
  { path: '/accounts/:accountId/sales_channels/:channelId/checkout-builder', name: 'StoreCheckoutBuilder', component: () => import('@/views/SalesChannels/StoreCheckoutBuilder.vue'), meta: { ...commerceGate, builderShell: true } },
  // Store editor shell (UAT parity A06b): StoreEditorLayout adds a per-store section
  // rail around the hub + section pages. URLs/route names unchanged; fullPage theme
  // routes and POS-oriented locations routes stay standalone above.
  {
    path: '/accounts/:accountId/sales_channels/:channelId',
    component: () => import('@/views/SalesChannels/StoreEditorLayout.vue'),
    meta: { ...commerceGate, storeEditor: true },
    children: [
      { path: '', name: 'SalesChannelDetail', component: () => import('@/views/SalesChannels/SalesChannelDetail.vue') },
      { path: 'navigation', name: 'StoreNavigation', component: () => import('@/views/SalesChannels/StoreNavigation.vue') },
      { path: 'navigation/new', name: 'StoreNavigationMenuCreate', component: () => import('@/views/SalesChannels/StoreNavigationMenuEditor.vue') },
      { path: 'navigation/:menuId', name: 'StoreNavigationMenuEdit', component: () => import('@/views/SalesChannels/StoreNavigationMenuEditor.vue') },
      { path: 'pages', name: 'StorePages', component: () => import('@/views/SalesChannels/StoreContentList.vue'), meta: { contentKind: 'page' } },
      { path: 'pages/new', name: 'StorePageCreate', component: () => import('@/views/SalesChannels/StoreContentEditor.vue'), meta: { contentKind: 'page' } },
      { path: 'pages/:entryId', name: 'StorePageEdit', component: () => import('@/views/SalesChannels/StoreContentEditor.vue'), meta: { contentKind: 'page' } },
      { path: 'blogs', name: 'StoreBlogs', component: () => import('@/views/SalesChannels/StoreContentList.vue'), meta: { contentKind: 'blog' } },
      { path: 'blogs/new', name: 'StoreBlogCreate', component: () => import('@/views/SalesChannels/StoreContentEditor.vue'), meta: { contentKind: 'blog' } },
      { path: 'blogs/:entryId', name: 'StoreBlogEdit', component: () => import('@/views/SalesChannels/StoreContentEditor.vue'), meta: { contentKind: 'blog' } },
      { path: 'campaigns', name: 'StoreCampaigns', component: () => import('@/views/SalesChannels/StoreCampaigns.vue') },
      { path: 'assets', name: 'StoreAssets', component: () => import('@/views/SalesChannels/StoreAssets.vue') },
      // Installed themes: the current theme, the library themes on the store, and a way into the builder.
      { path: 'themes', name: 'StoreThemes', component: () => import('@/views/SalesChannels/StoreThemes.vue') },
      // The store's Payments: every provider it has, Maropay sold at the top (the Shopify Payments model).
      { path: 'payments', name: 'StorePayments', component: () => import('@/views/SalesChannels/StorePaymentsPage.vue') },
      // The store's chatbot: its status and links into the one builder, or the way to add one.
      { path: 'chatbot', name: 'StoreChatbot', component: () => import('@/views/SalesChannels/StoreChatbotPage.vue') },
      // The store's business accounts: whether businesses can apply, what the form asks, and what an approved buyer gets.
      { path: 'trade_accounts', name: 'StoreTradeAccounts', component: () => import('@/views/SalesChannels/StoreTradeAccounts.vue') },
      // What people booked at the store, and what can be booked (a store that takes bookings).
      { path: 'bookings', name: 'StoreBookings', component: () => import('@/views/SalesChannels/StoreBookings.vue') },
      // Maropay on this store: activation checklist, methods, capture and the switch itself.
      { path: 'payments/maropay', name: 'StorePaymentsMaropay', component: () => import('@/views/Maropay/StoreMaropayPage.vue') },
    ],
  },

  // The shopper-facing storefront of a Maropost web store (UAT parity — Neelam-Store): full page, no admin
  // chrome, on the store's own paths. Links the real store doesn't serve land on its 404 page.
  {
    path: '/accounts/:accountId/sales_channels/:channelId/storefront',
    component: () => import('@/views/Storefront/StorefrontLayout.vue'),
    meta: { ...commerceGate, fullPage: true, shopper: true },
    children: [
      { path: '', name: 'StorefrontHome', component: () => import('@/views/Storefront/StorefrontHome.vue') },
      { path: 'page/:handle', name: 'StorefrontPage', component: () => import('@/views/Storefront/StorefrontContent.vue'), meta: { contentKind: 'page' } },
      { path: 'policies/:handle', name: 'StorefrontPolicy', component: () => import('@/views/Storefront/StorefrontContent.vue'), meta: { contentKind: 'policy' } },
      { path: 'collections/:handle', name: 'StorefrontCollection', component: () => import('@/views/Storefront/StorefrontCollection.vue') },
      { path: 'products/:handle', name: 'StorefrontProduct', component: () => import('@/views/Storefront/StorefrontProduct.vue') },
      { path: 'search', name: 'StorefrontSearch', component: () => import('@/views/Storefront/StorefrontSearch.vue') },
      { path: 'cart-page', name: 'StorefrontCart', component: () => import('@/views/Storefront/StorefrontCart.vue') },
      // The products the shopper saved with a heart, on a store whose theme has a wishlist (Lumos); the store's 404 elsewhere.
      { path: 'wishlist', name: 'StorefrontWishlist', component: () => import('@/views/Storefront/StorefrontWishlist.vue') },
      // The shopper's own page: sign in (mocked), then their subscriptions (on a store that sells them) and orders.
      // A business buyer's own pages: saved lists, quotes and orders on a schedule.
      { path: 'account/lists/:id?', name: 'StorefrontLists', component: () => import('@/views/Storefront/StorefrontLists.vue') },
      { path: 'account/quotes', name: 'StorefrontQuotes', component: () => import('@/views/Storefront/StorefrontQuotes.vue') },
      { path: 'account/quotes/:number', name: 'StorefrontQuote', component: () => import('@/views/Storefront/StorefrontQuote.vue') },
      { path: 'account/approvals', name: 'StorefrontApprovals', component: () => import('@/views/Storefront/StorefrontApprovals.vue') },
      { path: 'account/invoices', name: 'StorefrontInvoices', component: () => import('@/views/Storefront/StorefrontInvoices.vue') },
      { path: 'account/repeat-orders', name: 'StorefrontRepeats', component: () => import('@/views/Storefront/StorefrontRepeats.vue') },
      { path: 'account/company', name: 'StorefrontCompany', component: () => import('@/views/Storefront/StorefrontCompany.vue') },
      { path: 'account', name: 'StorefrontAccount', component: () => import('@/views/Storefront/StorefrontAccount.vue') },
      // One of the signed-in shopper's orders on this store, by its number without the "#".
      { path: 'account/orders/:number', name: 'StorefrontOrder', component: () => import('@/views/Storefront/StorefrontOrder.vue') },
      // A store's business accounts: the application a business sends (only while the store takes them), and an approved
      // trade buyer's order on one page. Anyone else is told what each is for.
      { path: 'trade/apply', name: 'StorefrontTradeApply', component: () => import('@/views/Storefront/StorefrontTradeApply.vue') },
      // One application's own page: the link an applicant keeps to see where it stands.
      { path: 'trade/applications/:id', name: 'StorefrontTradeApplication', component: () => import('@/views/Storefront/StorefrontTradeApplication.vue') },
      // Booking a time with the store, and one booking's own page.
      { path: 'book/:bookingId?', name: 'StorefrontBooking', component: () => import('@/views/Storefront/StorefrontBooking.vue') },
      { path: 'quick-order', name: 'StorefrontQuickOrder', component: () => import('@/views/Storefront/StorefrontQuickOrder.vue') },
      // Takes the payment through the store's Maropay setup; query: buy/qty/variant (express buy-now), express, session.
      { path: 'checkout', name: 'StorefrontCheckout', component: () => import('@/views/Storefront/StorefrontCheckout.vue'), meta: { minimalChrome: true } },
      { path: ':pathMatch(.*)*', name: 'StorefrontNotFound', component: () => import('@/views/Storefront/StorefrontNotFound.vue') },
    ],
  },

  // 5.8 Maropay — the account's payments workspace (rail shell), Commerce Cloud
  // online first. Setup is a standalone builder shell, declared before the
  // workspace so its static segment wins over the workspace's catch-all child.
  { path: '/accounts/:accountId/maropay/setup', name: 'MaropaySetup', component: () => import('@/views/Maropay/MaropaySetupWizard.vue'), meta: { ...commerceGate, builderShell: true } },
  {
    path: '/accounts/:accountId/maropay',
    component: () => import('@/views/Maropay/MaropayLayout.vue'),
    meta: { ...commerceGate, railShell: true },
    children: [
      { path: '', name: 'MaropayOverview', component: () => import('@/views/Maropay/MaropayOverview.vue') },
      { path: 'transactions', name: 'MaropayTransactions', component: () => import('@/views/Maropay/MaropayTransactions.vue') },
      { path: 'transactions/:paymentId', name: 'MaropayPaymentDetail', component: () => import('@/views/Maropay/MaropayPaymentDetail.vue') },
      { path: 'payouts', name: 'MaropayPayouts', component: () => import('@/views/Maropay/MaropayPayouts.vue') },
      { path: 'payouts/:payoutId', name: 'MaropayPayoutDetail', component: () => import('@/views/Maropay/MaropayPayoutDetail.vue') },
      { path: 'disputes', name: 'MaropayDisputes', component: () => import('@/views/Maropay/MaropayDisputes.vue') },
      { path: 'disputes/:disputeId', name: 'MaropayDisputeDetail', component: () => import('@/views/Maropay/MaropayDisputeDetail.vue') },
      { path: 'settings', name: 'MaropaySettings', component: () => import('@/views/Maropay/MaropaySettings.vue') },
      // Maropay on one store, inside Maropay's frame — the same page the store editor shows as StorePaymentsMaropay.
      { path: 'stores/:channelId', name: 'MaropayStorePayments', component: () => import('@/views/Maropay/StoreMaropayPage.vue'), props: { frame: 'maropay' } },
      // Unknown sub-paths land on the overview (Merchandising precedent).
      { path: ':pathMatch(.*)*', redirect: (to) => ({ name: 'MaropayOverview', params: { accountId: to.params.accountId } }) },
    ],
  },

  // 6. Marketing
  ...pagesOf(['marketing'], [
  { path: '/accounts/:accountId/marketing', name: 'MarketingHome', component: () => import('@/views/Marketing/MarketingLanding.vue') },
  { path: '/accounts/:accountId/content', name: 'ContentLanding', component: () => import('@/views/Marketing/ContentLanding.vue') },
  { path: '/accounts/:accountId/campaigns/new', name: 'CreateCampaign', component: () => import('@/views/Marketing/CampaignTypeChooser.vue') },
  { path: '/accounts/:accountId/campaigns/new/email', name: 'CreateEmailCampaign', component: () => import('@/views/Marketing/CreateCampaign.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/campaigns/new_ab_test', name: 'CreateAbCampaign', component: () => import('@/views/Marketing/CreateAbCampaign.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/campaigns', name: 'EmailCampaigns', component: () => import('@/views/Marketing/EmailCampaigns.vue') },
  { path: '/accounts/:accountId/campaigns/:id/report', name: 'CampaignReport', component: () => import('@/views/Marketing/CampaignReportDetail.vue') },
  { path: '/accounts/:accountId/journeys/new', name: 'CreateJourney', component: () => import('@/views/Marketing/JourneySelection.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/journeys/new/scratch', name: 'CreateJourneyScratch', component: () => import('@/views/Marketing/CreateJourneyScratch.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/journeys/new/template', name: 'CreateJourneyFromTemplate', component: () => import('@/views/Marketing/JourneyTemplateWizard.vue'), meta: { builderShell: true } },
  // Production path (liquid-sky builder). The old sandbox path redirects so bookmarks keep working.
  { path: '/accounts/:accountId/journeys/:id/journey-builder', name: 'JourneyBuilder', component: () => import('@/views/Marketing/JourneyBuilder.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/journeys/:id/builder', redirect: to => ({ name: 'JourneyBuilder', params: to.params }) },
  { path: '/accounts/:accountId/acquisition/forms/create', name: 'FormBuilder', component: () => import('@/views/Marketing/FormBuilder.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/sms_campaigns/new', name: 'CreateSmsCampaign', component: () => import('@/views/Marketing/CreateSmsCampaign.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/sms_campaigns', name: 'SmsCampaigns', component: () => import('@/views/Marketing/SmsCampaigns.vue') },
  { path: '/accounts/:accountId/transactional_campaigns/new', name: 'CreateTransactional', component: () => import('@/views/Marketing/CreateTransactional.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/transactional_campaigns', name: 'TransactionalEmail', component: () => import('@/views/Marketing/TransactionalEmail.vue') },
  { path: '/accounts/:accountId/transactional_sms/new', name: 'CreateTransactionalSms', component: () => import('@/views/Marketing/CreateTransactionalSms.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/transactional_sms', name: 'TransactionalSms', component: () => import('@/views/Marketing/TransactionalSms.vue') },
  { path: '/accounts/:accountId/campaign_tags', name: 'CampaignTags', component: () => import('@/views/Marketing/CampaignTags.vue') },
  // Aligned to UAT's paths; the old sandbox path keeps working.
  { path: '/accounts/:accountId/acquisition', redirect: to => `/accounts/${to.params.accountId}/acquisition/forms` },
  { path: '/accounts/:accountId/acquisition/forms', name: 'AcquisitionForms', component: () => import('@/views/Marketing/AcquisitionForms.vue') },
  { path: '/accounts/:accountId/acquisition/forms/select', name: 'FormSelection', component: () => import('@/views/Marketing/FormSelection.vue') },
  { path: '/accounts/:accountId/landing_pages', name: 'LandingPages', component: () => import('@/views/Marketing/LandingPages.vue') },
  // Aligned to UAT's singular path; the old plural one keeps working.
  { path: '/accounts/:accountId/landing_pages/template', name: 'LandingPageTemplates', component: () => import('@/views/Marketing/LandingPageTemplates.vue') },
  { path: '/accounts/:accountId/landing_pages/templates', redirect: to => `/accounts/${to.params.accountId}/landing_pages/template` },
  { path: '/accounts/:accountId/landing_pages/create', name: 'LandingPageBuilderChooser', component: () => import('@/views/Marketing/LandingPageBuilderChooser.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/landing_pages/editor/:id/edit', name: 'LandingPageEditor', component: () => import('@/views/Marketing/LandingPageEditor.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/lead_ads', name: 'LeadAds', component: () => import('@/views/Marketing/LeadAds.vue') },
  { path: '/accounts/:accountId/lead_ads/new', name: 'CreateLeadAd', component: () => import('@/views/Marketing/LeadAdForm.vue') },
  { path: '/accounts/:accountId/lead_ads/:id/edit', name: 'EditLeadAd', component: () => import('@/views/Marketing/LeadAdForm.vue') },
  { path: '/accounts/:accountId/signup_forms', name: 'SignupForms', component: () => import('@/views/Marketing/SignupForms.vue') },
  { path: '/accounts/:accountId/surveys', name: 'Surveys', component: () => import('@/views/Marketing/Surveys.vue') },
  { path: '/accounts/:accountId/journeys', name: 'Journeys', component: () => import('@/views/Marketing/Journeys.vue') },
  { path: '/accounts/:accountId/data_journeys', name: 'DataJourneys', component: () => import('@/views/Marketing/DataJourneys.vue') },
  { path: '/accounts/:accountId/data_journeys/:id/builder', name: 'DataJourneyBuilder', component: () => import('@/views/Marketing/JourneyBuilder.vue'), meta: { builderShell: true, flowDomain: 'data' } },
  { path: '/accounts/:accountId/data_journeys/:id/instances', name: 'DataJourneyInstances', component: () => import('@/views/Marketing/DataJourneyInstances.vue') },
  { path: '/accounts/:accountId/contents', name: 'EmailContent', component: () => import('@/views/Marketing/EmailContent.vue') },
  { path: '/accounts/:accountId/contents/template', name: 'ContentTemplates', component: () => import('@/views/Marketing/ContentTemplates.vue') },
  // Two near-identical choosers in the source; one component, told apart by meta.
  { path: '/accounts/:accountId/contents/select', name: 'ContentEditorChooser', component: () => import('@/views/Marketing/ContentEditorChooser.vue'), meta: { chooserMode: 'content' } },
  { path: '/accounts/:accountId/content_templates/select_editor', name: 'TemplateEditorChooser', component: () => import('@/views/Marketing/ContentEditorChooser.vue'), meta: { chooserMode: 'template' } },
  { path: '/accounts/:accountId/content_templates/layouts', name: 'TemplateLayouts', component: () => import('@/views/Marketing/TemplateLayouts.vue') },
  { path: '/accounts/:accountId/contents/:id/preview', name: 'EmailContentPreview', component: () => import('@/views/Marketing/EmailContentPreview.vue') },
  { path: '/accounts/:accountId/archive', name: 'ContentArchives', component: () => import('@/views/Marketing/ContentArchives.vue') },
  { path: '/accounts/:accountId/contents/editor/:id', name: 'EmailContentEditor', component: () => import('@/views/Marketing/EmailContentEditor.vue'), meta: { builderShell: true } },
  { path: '/accounts/:accountId/dynamic_contents', name: 'DynamicContent', component: () => import('@/views/Marketing/DynamicContent.vue') },
  { path: '/accounts/:accountId/dynamic_contents/new', name: 'DynamicContentCreate', component: () => import('@/views/Marketing/DynamicContentEditor.vue') },
  { path: '/accounts/:accountId/dynamic_contents/:id/edit', name: 'DynamicContentEdit', component: () => import('@/views/Marketing/DynamicContentEditor.vue') },
  // Production path for the Image Library is literally /folders (UAT parity).
  { path: '/accounts/:accountId/folders', name: 'ImageLibrary', component: () => import('@/views/Marketing/ImageLibrary.vue') },
  { path: '/accounts/:accountId/images', redirect: (to) => ({ name: 'ImageLibrary', params: to.params }) },
  { path: '/accounts/:accountId/footers', name: 'FooterManagement', component: () => import('@/views/Marketing/FooterManagement.vue') },
  { path: '/accounts/:accountId/footers/new', name: 'FooterCreate', component: () => import('@/views/Marketing/FooterCreate.vue') },
  { path: '/accounts/:accountId/footers/:id', name: 'FooterDetail', component: () => import('@/views/Marketing/FooterDetail.vue') },
  { path: '/accounts/:accountId/footers/:id/preview', name: 'FooterPreview', component: () => import('@/views/Marketing/FooterPreview.vue') },
  { path: '/accounts/:accountId/image_groups', name: 'OptimizeOnOpen', component: () => import('@/views/Marketing/OptimizeOnOpen.vue') },
  { path: '/accounts/:accountId/image_groups/new', name: 'ImageGroupCreate', component: () => import('@/views/Marketing/ImageGroupEditor.vue') },
  { path: '/accounts/:accountId/image_groups/:id/edit', name: 'ImageGroupEdit', component: () => import('@/views/Marketing/ImageGroupEditor.vue') },
  { path: '/accounts/:accountId/content_feeds', name: 'ContentFeeds', component: () => import('@/views/Marketing/ContentFeeds.vue') },
  { path: '/accounts/:accountId/coupon_banks', name: 'CouponBanks', component: () => import('@/views/Marketing/CouponBanks.vue') },
  { path: '/accounts/:accountId/preference_pages', name: 'PreferencePages', component: () => import('@/views/Marketing/PreferencePages.vue') },
  { path: '/accounts/:accountId/live_content_images', name: 'CountdownTimer', component: () => import('@/views/Marketing/CountdownTimer.vue') },
  ]),

  // 7. Service
  // Service desk lives under /service/:accountId in production; the old sandbox
  // path redirects so bookmarks keep working.
  ...pagesOf(['service'], [
  { path: '/service/:accountId/tickets', name: 'Tickets', component: () => import('@/views/Service/Tickets.vue') },
  { path: '/service/:accountId/tickets/create-new', name: 'TicketCreate', component: () => import('@/views/Service/TicketCreate.vue') },
  { path: '/service/:accountId/tickets/:id', name: 'TicketDetail', component: () => import('@/views/Service/TicketDetail.vue') },
  { path: '/accounts/:accountId/service', redirect: (to) => ({ name: 'Tickets', params: { accountId: to.params.accountId } }) },
  ]),
  ...pagesOf(['service', 'commerce'], [
  { path: '/accounts/:accountId/chatbot', name: 'ChatbotList', component: () => import('@/views/Service/ChatbotList.vue') },
  { path: '/accounts/:accountId/chatbot/archived', name: 'ChatbotArchived', component: () => import('@/views/Service/ChatbotArchived.vue') },
  { path: '/accounts/:accountId/chatbot/:id/conversations', name: 'ChatbotConversations', component: () => import('@/views/Service/ChatbotConversations.vue') },
  { path: '/accounts/:accountId/chatbot/:id', name: 'ChatbotBuilder', component: () => import('@/views/Service/ChatbotBuilder.vue'), meta: { builderShell: true } },
  ]),

  // 8. Da Vinci
  { path: '/accounts/:accountId/da-vinci', name: 'DaVinciAI', component: () => import('@/views/DaVinci/DaVinciAI.vue') },
  { path: '/accounts/:accountId/da-vinci/dashboard', name: 'DaVinciDashboard', component: () => import('@/views/DaVinci/DaVinciAI.vue') },
  {
    path: '/accounts/:accountId/da-vinci/copilot/:conversationId?',
    name: 'DaVinciCopilot',
    component: () => import('@/views/DaVinci/DaVinciCopilot.vue'),
    meta: { flush: true, samePage: true },
  },
  {
    path: '/accounts/:accountId/da-vinci/experience',
    name: 'DaVinciExperience',
    component: () => import('@/views/DaVinci/DaVinciExperience.vue'),
    meta: { fullPage: true },
  },
  // Da Vinci makes a store: the question, then one store being made (samePage: the first message gives it its id).
  {
    path: '/accounts/:accountId/da-vinci/store/:briefId?',
    name: 'DaVinciStore',
    component: () => import('@/views/DaVinci/DaVinciStoreMaker.vue'),
    meta: { ...commerceGate, fullPage: true, samePage: true },
  },

  // 9. App Store (formerly Integrations)
  { path: '/accounts/:accountId/app_store', name: 'AppStore', component: () => import('@/views/Integrations/Integrations.vue') },

  // 10. Settings & User Account
  {
    path: '/accounts/:accountId/settings',
    name: 'Settings',
    component: () => import('@/views/Settings/SettingsLayout.vue'),
    redirect: { name: 'SettingsAccountDefaults' },
    meta: { railShell: true },
    children: [
      { path: 'general',             name: 'SettingsGeneral',            component: () => import('@/views/Settings/pages/GeneralPage.vue') },
      { path: 'notifications',       name: 'SettingsNotifications',      component: () => import('@/views/Settings/pages/NotificationsPage.vue') },
      { path: 'account-defaults',    name: 'SettingsAccountDefaults',    component: () => import('@/views/Settings/pages/AccountDefaultsPage.vue') },
      { path: 'account-billing',     redirect: to => ({ name: 'Billing', params: { accountId: to.params.accountId } }) },
      { path: 'users-permissions',   name: 'SettingsUsersPermissions',   component: () => import('@/views/Settings/pages/UsersPermissionsPage.vue') },
      { path: 'partner-access',      name: 'SettingsPartnerAccess',      component: () => import('@/views/Settings/pages/PartnerAccessPage.vue') },
      { path: 'roles',               name: 'SettingsRoles',              component: () => import('@/views/Settings/pages/RolesPermissionsPage.vue') },
      { path: 'roles/:roleId',       name: 'SettingsRoleDetail',         component: () => import('@/views/Settings/pages/RoleDetailPage.vue') },
      { path: 'audit-log',           name: 'SettingsAuditLog',           component: () => import('@/views/Settings/pages/AuditLogPage.vue') },
      { path: 'api-keys',            name: 'SettingsApiKeys',            component: () => import('@/views/Settings/pages/ApiKeysPage.vue') },
      { path: 'connections',         redirect: to => ({ name: 'SettingsApiKeys', params: to.params }) },
      { path: 'http-post-urls',      name: 'SettingsHttpPostUrls',       component: () => import('@/views/Settings/pages/HttpPostUrlsPage.vue') },
      { path: 'background-jobs',     name: 'SettingsBackgroundJobs',     component: () => import('@/views/Settings/pages/BackgroundJobsPage.vue') },
      { path: 'dns-setup',           name: 'SettingsDnsSetup',           component: () => import('@/views/Settings/pages/DnsSetupPage.vue') },
      { path: 'integrations',        name: 'SettingsIntegrations',       component: () => import('@/views/Settings/pages/IntegrationsPage.vue') },
      { path: 'tracking-analytics',  name: 'SettingsTrackingAnalytics',  component: () => import('@/views/Settings/pages/TrackingAnalyticsPage.vue') },
      { path: 'privacy-consent',     name: 'SettingsPrivacyConsent',     component: () => import('@/views/Settings/pages/PrivacyConsentPage.vue') },
      { path: 'security',            name: 'SettingsSecurity',           component: () => import('@/views/Settings/pages/SecurityPage.vue') },
      { path: 'store-profile',       name: 'SettingsStoreProfile',       component: () => import('@/views/Settings/pages/StoreProfilePage.vue') },
      { path: 'sales-channels',      name: 'SettingsSalesChannels',      component: () => import('@/views/Settings/pages/SalesChannelsPage.vue') },
      { path: 'payment-account',     name: 'SettingsPaymentAccount',     component: () => import('@/views/Settings/pages/PaymentAccountPage.vue') },
      // Service — one rail group. An inbox opens a detail page (tabs in ?tab=);
      // creating one is a 2-step wizard. `service` stays as the entry point.
      { path: 'service',                  name: 'SettingsService',               redirect: to => ({ name: 'SettingsServiceInboxes', params: to.params }) },
      { path: 'service/inboxes',          name: 'SettingsServiceInboxes',        component: () => import('@/views/Settings/pages/service/ServiceInboxesPage.vue') },
      { path: 'service/inboxes/new',      name: 'SettingsServiceInboxCreate',    component: () => import('@/views/Settings/pages/service/ServiceInboxCreatePage.vue') },
      { path: 'service/inboxes/:inboxId', name: 'SettingsServiceInbox',          component: () => import('@/views/Settings/pages/service/ServiceInboxPage.vue') },
      { path: 'service/reply-templates',  name: 'SettingsServiceReplyTemplates', component: () => import('@/views/Settings/pages/service/ServiceReplyTemplatesPage.vue') },
      { path: 'service/ticket-types',     name: 'SettingsServiceTicketTypes',    component: () => import('@/views/Settings/pages/service/ServiceTicketTypesPage.vue') },
      { path: 'service/tags',             name: 'SettingsServiceTags',           component: () => import('@/views/Settings/pages/service/ServiceTagsPage.vue') },
      { path: 'service/agents',           name: 'SettingsServiceAgents',         component: () => import('@/views/Settings/pages/service/ServiceAgentsPage.vue') },
      { path: 'ai-settings',         name: 'SettingsAiSettings',         component: () => import('@/views/Settings/pages/AiSettingsPage.vue') },
    ],
  },
  // The live app's addresses for two pages of the menu under the name.
  { path: '/accounts/:accountId/connections', redirect: to => ({ name: 'SettingsIntegrations', params: to.params }) },
  { path: '/accounts/:accountId/process-queue', redirect: to => ({ name: 'SettingsBackgroundJobs', params: to.params }) },
  // Account & Billing — standalone area, separate from app Settings
  { path: '/accounts/:accountId/billing', name: 'Billing', component: () => import('@/views/Billing/BillingView.vue') },

  // Notifications — the bell's "See all" page (mirrors the real product's URL shape)
  { path: '/accounts/:accountId/notifications', name: 'Notifications', component: () => import('@/views/Notifications/NotificationsView.vue') },

  // What's new — change notes for people who demo the prototype (user menu › What's new)
  { path: '/accounts/:accountId/whats-new', name: 'WhatsNew', component: () => import('@/views/WhatsNew/WhatsNew.vue') },

  // PLG — trial signup, plan selection, mock hosted checkout
  // The orb / one-question-at-a-time signup, kept for comparison. `/signup` is now the real trial journey (trialLabRoutes).
  { path: '/signup-legacy', name: 'SignupLegacy', component: () => import('@/views/Plg/SignupView.vue'), meta: { fullPage: true } },
  { path: '/accounts/:accountId/plans', name: 'Plans', component: () => import('@/views/Plg/PlansView.vue') },
  { path: '/accounts/:accountId/trial-ended', name: 'TrialEnded', component: () => import('@/views/Plg/TrialEndedView.vue') },
  { path: '/accounts/:accountId/checkout', name: 'Checkout', component: () => import('@/views/Plg/CheckoutView.vue'), meta: { fullPage: true } },

  { path: '/accounts/:accountId/design-system', name: 'DesignSystemDemo', component: () => import('@/views/Settings/DesignSystemDemo.vue') },

  // Presentation surfaces — stakeholder showcase landing, talk deck, reel title cards
  { path: '/showcase', name: 'Showcase', component: () => import('@/views/Showcase/ShowcaseView.vue'), meta: { fullPage: true } },
  { path: '/wow', redirect: '/showcase' },
  { path: '/deck', name: 'Deck', component: () => import('@/views/Deck/DeckView.vue'), meta: { fullPage: true } },
  { path: '/reel', name: 'Reel', component: () => import('@/views/Reel/ReelView.vue'), meta: { fullPage: true } },
  { path: '/reel/fly', name: 'ReelFly', component: () => import('@/views/Reel/ReelFlyView.vue'), meta: { fullPage: true } },
  { path: '/accounts/:accountId/chart-lab', name: 'ChartLab', component: () => import('@/views/ChartLab/ChartLabView.vue'), meta: { fullPage: true } },
  { path: '/accounts/:accountId/dashboard-lab', name: 'DashboardLab', component: () => import('@/views/ChartLab/DashboardLabView.vue') },
  { path: '/accounts/:accountId/dashboard-lab-2', name: 'DashboardLab2', component: () => import('@/views/ChartLab/DashboardLab2View.vue') },
  { path: '/accounts/:accountId/dashboard-shadcn', name: 'DashboardShadcn', component: () => import('@/views/ShadcnDashboard/ShadcnDashboardView.vue') },
  { path: '/accounts/:accountId/dashboard-evil', name: 'DashboardEvil', component: () => import('@/views/EvilDashboard/EvilDashboardView.vue') },
  // Gradient exploration — copy of the Overview dashboard pinned to the
  // socialGradient palette. Production /dashboard is untouched.
  { path: '/accounts/:accountId/dashboard-gradient', name: 'DashboardGradient', component: () => import('@/views/DashboardGradient/DashboardGradientView.vue') },
  { path: '/accounts/:accountId/dashboard-gradient/:dashboardId', name: 'DashboardGradientDetail', component: () => import('@/views/DashboardGradient/DashboardGradientView.vue') },

  // Page-archetype gallery — an engineering reference, not a product surface.
  // No :accountId (the guard is a no-op without one) and no gating; the parent's
  // railShell meta is what collapses the global sidebar behind the Templates rail.
  {
    path: '/templates',
    component: () => import('@/views/Templates/TemplatesLayout.vue'),
    meta: { railShell: true },
    children: [
      { path: '', name: 'TemplatesIndex', component: () => import('@/views/Templates/TemplatesIndex.vue') },
      { path: 'list', name: 'TemplateList', component: () => import('@/views/Templates/TemplateListPage.vue') },
      { path: 'detail', name: 'TemplateDetail', component: () => import('@/views/Templates/TemplateDetailPage.vue') },
      { path: 'form-drawer', name: 'TemplateFormDrawer', component: () => import('@/views/Templates/TemplateFormDrawerPage.vue') },
      { path: 'landing', name: 'TemplateLanding', component: () => import('@/views/Templates/TemplateLandingPage.vue') },
      { path: 'wizard', name: 'TemplateWizard', component: () => import('@/views/Templates/TemplateWizardPage.vue'), meta: { templateFill: true } },
      { path: 'builder', name: 'TemplateBuilder', component: () => import('@/views/Templates/TemplateBuilderPage.vue'), meta: { templateFill: true } },
      { path: 'states', name: 'TemplateStates', component: () => import('@/views/Templates/TemplateStatesPage.vue') },
      { path: 'loader', name: 'TemplateLoader', component: () => import('@/views/Templates/TemplateLoaderPage.vue') },
    ],
  },

  // The partner portal: where app partners, agencies and Trusted Advisors work with Maropost. No :accountId,
  // a partner has no store of its own here. Today's portal is the same pages at /partners-today. Pages and rules: src/partners/.
  {
    path: PORTAL_ROUTE,
    component: () => import('@/views/PartnerPortal/PartnerLayout.vue'),
    meta: { fullPage: true, partnerPortal: true },
    beforeEnter: enterPortal,
    children: [
      { path: '', name: 'PartnerHome', component: () => import('@/views/PartnerPortal/PartnerHome.vue') },
      { path: 'apps', name: 'PartnerApps', component: () => import('@/views/PartnerPortal/PartnerApps.vue') },
      { path: 'apps/:appId', name: 'PartnerApp', component: () => import('@/views/PartnerPortal/PartnerApp.vue') },
      { path: 'profile', name: 'PartnerProfile', component: () => import('@/views/PartnerPortal/PartnerProfile.vue') },
      { path: 'referrals', name: 'PartnerReferrals', component: () => import('@/views/PartnerPortal/PartnerReferrals.vue') },
      { path: 'tier', name: 'PartnerTier', component: () => import('@/views/PartnerPortal/PartnerTier.vue') },
      { path: 'earnings', name: 'PartnerEarnings', component: () => import('@/views/PartnerPortal/PartnerEarnings.vue') },
      { path: 'themes', name: 'PartnerThemes', component: () => import('@/views/PartnerPortal/PartnerThemes.vue') },
      { path: 'themes/:themeId', name: 'PartnerTheme', component: () => import('@/views/PartnerPortal/PartnerTheme.vue') },
      { path: 'merchants', name: 'PartnerMerchants', component: () => import('@/views/PartnerPortal/PartnerMerchants.vue') },
      { path: 'accounts', name: 'PartnerAccounts', component: () => import('@/views/PartnerPortal/PartnerAccounts.vue') },
      { path: 'team', name: 'PartnerTeam', component: () => import('@/views/PartnerPortal/PartnerTeam.vue') },
      { path: 'settings', name: 'PartnerSettings', component: () => import('@/views/PartnerPortal/PartnerSettings.vue') },
      { path: 'docs', name: 'PartnerDocs', component: () => import('@/views/PartnerPortal/PartnerDocs.vue') },
      { path: ':rest(.*)*', redirect: ({ params: { today } }) => ({ name: 'PartnerHome', params: { today } }) },
    ],
  },
  // Maropost's side of it: what waits, partners and who applied, apps, themes, agency partners, submissions, what takes two people and billing.
  {
    path: '/partner-admin',
    component: () => import('@/views/PartnerAdmin/AdminLayout.vue'),
    meta: { fullPage: true, partnerPortal: true },
    children: [
      { path: '', name: 'PartnerAdminHome', component: () => import('@/views/PartnerAdmin/AdminHome.vue') },
      { path: 'apps', name: 'PartnerAdminApps', component: () => import('@/views/PartnerAdmin/AdminApps.vue') },
      { path: 'themes', name: 'PartnerAdminThemes', component: () => import('@/views/PartnerAdmin/AdminThemes.vue') },
      { path: 'accounts', name: 'PartnerAdminAccounts', component: () => import('@/views/PartnerAdmin/AdminAccounts.vue') },
      { path: 'apps/:appId', name: 'PartnerAdminApp', component: () => import('@/views/PartnerAdmin/AdminAppReview.vue') },
      { path: 'profiles', name: 'PartnerAdminProfiles', component: () => import('@/views/PartnerAdmin/AdminProfiles.vue') },
      { path: 'profiles/:companyId', name: 'PartnerAdminProfile', component: () => import('@/views/PartnerAdmin/AdminProfileReview.vue') },
      { path: 'submissions', name: 'PartnerAdminSubmissions', component: () => import('@/views/PartnerAdmin/AdminSubmissions.vue') },
      { path: 'partners', name: 'PartnerAdminPartners', component: () => import('@/views/PartnerAdmin/AdminPartners.vue') },
      { path: 'partners/:companyId', name: 'PartnerAdminPartner', component: () => import('@/views/PartnerAdmin/AdminPartner.vue') },
      { path: 'approvals', name: 'PartnerAdminApprovals', component: () => import('@/views/PartnerAdmin/AdminApprovals.vue') },
      { path: 'billing', name: 'PartnerAdminBilling', component: () => import('@/views/PartnerAdmin/AdminBilling.vue') },
      { path: ':rest(.*)*', redirect: '/partner-admin' },
    ],
  },
  // What anybody can fill in: the form behind a partner's referral link, and asking to become a partner.
  { path: '/get-started', name: 'PartnerLead', component: () => import('@/views/PartnerMarket/GetStarted.vue'), meta: { fullPage: true, partnerPortal: true } },
  { path: '/become-a-partner', name: 'PartnerApply', component: () => import('@/views/PartnerMarket/BecomePartner.vue'), meta: { fullPage: true, partnerPortal: true } },
  // Its public side: the app store and the agency directory, each app and agency at an address with its name.
  {
    path: '/apps',
    component: () => import('@/views/PartnerMarket/MarketLayout.vue'),
    meta: { fullPage: true, partnerPortal: true },
    children: [
      { path: '', name: 'PartnerAppStore', component: () => import('@/views/PartnerMarket/AppStore.vue') },
      { path: ':slug', name: 'PartnerAppPage', component: () => import('@/views/PartnerMarket/AppPage.vue') },
      { path: '/your-apps', name: 'PartnerYourApps', component: () => import('@/views/PartnerMarket/YourApps.vue') },
      { path: '/agencies', name: 'PartnerDirectory', component: () => import('@/views/PartnerMarket/AgencyDirectory.vue') },
      { path: '/agencies/:slug', name: 'PartnerAgency', component: () => import('@/views/PartnerMarket/AgencyPage.vue') },
    ],
  },

  // Trial Lab — four free-trial onboarding prototypes (design research, not a product surface).
  ...trialLabRoutes,
  // The current live app in the new design system: its own menu and addresses (src/current/).
  ...currentRoutes,

  // The link people are sent opens on Da Vinci, which asks their name and points them at the
  // dashboard. A redirect keeps the query, so `/?name=Sarah` and `/?debug=1` arrive intact.
  { path: '/', redirect: '/accounts/2000290/da-vinci/experience' },
  // An address from before "/accounts/" was in it.
  { path: '/:accountId(\\d+)/:rest(.*)*', redirect: to => ({ path: `/accounts${to.path}`, query: to.query, hash: to.hash }) },
  // A link to an account the person signed in is not a user of.
  { path: '/accounts/:accountId/no-access', name: 'AccountNoAccess', component: () => import('@/views/Settings/AccountNoAccess.vue') },
  // Catchall
  { path: '/:pathMatch(.*)*', redirect: '/accounts/2000290/dashboard' }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior,
})

// A personal link: `?name=Sarah` on the address a visitor opens, on any page, says who they are. It is
// read once, on the way in, and dropped from the address (the first navigation replaces the entry), so
// a forwarded link does not carry the name. Only a real name is kept: see src/visitor/visitorName.ts.
//
// A tour link: `?tour=b2b` offers that guided tour (src/tour/tour.ts) in this tab, and is dropped from
// the address the same way. It is read on any link, so the What's new page can offer the tour too. A
// tour the app does not have is ignored.
router.beforeEach((to, from) => {
  if (to.meta.currentApp) return true
  const arriving = from === START_LOCATION && 'name' in to.query
  if (!arriving && !('tour' in to.query)) return true
  const given = Array.isArray(to.query.name) ? to.query.name[0] : to.query.name
  if (arriving && typeof given === 'string') useUserProfile().setName(given)
  const tour = tourFromQuery(to.query.tour)
  if (tour) useDemoTourStore().offer(tour)
  const query = { ...to.query }
  if (arriving) delete query.name
  delete query.tour
  return { path: to.path, query, hash: to.hash, replace: from === START_LOCATION }
})

/**
 * Keeps the active account in sync with the account in the address, so every
 * subscription gate (sidebar locks, chatbot capabilities, billing, settings)
 * reflects the account you are actually looking at — not a stale switcher choice.
 * The replica keeps the live account in its addresses; no sandbox account applies there, but one someone signed up for does.
 */
function followAccount(to: RouteLocationNormalized) {
  if (to.meta.currentApp && !usePlgStore().signedUp(String(to.params.accountId ?? ''))) return
  const accounts = useAccountsStore()
  const routeAccountId = Array.isArray(to.params.accountId) ? to.params.accountId[0] : to.params.accountId
  if (routeAccountId && routeAccountId !== accounts.activeId && accounts.accounts.some(a => a.id === routeAccountId)) {
    accounts.switchTo(routeAccountId)
  }
}

// Arriving from outside, no page can ask to stay: the sidebar is the address's own account from the first paint.
router.beforeEach((to, from) => { if (from === START_LOCATION) followAccount(to) })

// After every other guard: a page that asks about unsaved changes, and is told to stay, stays in its own account.
router.beforeResolve((to) => {
  if (to.meta.currentApp) return true
  const accounts = useAccountsStore()
  // The plan decides what the account subscribes to, so its store has to be there before the gate asks.
  usePlgStore()

  followAccount(to)

  // Never another account's address over your own account's data. A store's shoppers have no account here.
  const asked = to.params.accountId
  if (asked && !to.meta.shopper && to.name !== 'AccountNoAccess' && !accounts.accounts.some((account) => account.id === asked)) {
    return { name: 'AccountNoAccess', params: { accountId: asked }, replace: true }
  }

  // One rule, shared with whatever offers a page before going there (src/router/access.ts).
  const { open, missing } = metaAccess(to.meta, accounts)
  if (open) return true
  const params = { accountId: accounts.activeId }
  // An account someone signed up for buys what is closed itself: the plans open on that cloud.
  return accounts.signedUp ? { name: 'Plans', params, query: { cloud: missing[0] } } : { name: 'CommerceCloudLanding', params }
})

// Once a page is certain to be left, and before the next one takes its place.
router.beforeResolve(() => notePane())

countPages(router)

// Fallback title from the route name; a level-1 MpPageHeader replaces it with its heading.
// A replica screen's route name is its address (`cur:…`): its fallback is its menu title.
// A change of query alone (a tab, a selected ticket) keeps the title the page's heading set.
router.afterEach((to, from) => {
  if (to.path !== from.path) {
    if (to.meta.current) setPageTitle(to.meta.current.title)
    else setPageTitle(typeof to.name === 'string' ? titleFromRouteName(to.name) : undefined)
  }
  // Someone who has been inside the application does not need Da Vinci's "New here?" tip.
  if (!to.meta.fullPage) markDashboardTipSeen()
})

export default router
