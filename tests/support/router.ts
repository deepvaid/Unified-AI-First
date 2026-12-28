import { createMemoryHistory, createRouter } from 'vue-router'
import { PLACES } from '../../src/davinci/places.ts'

/** Pages an answer leads to by name, that Da Vinci's list of places does not name. */
const NAMES = ['EmailCampaigns', 'SmsCampaigns', 'Tickets', 'AllContacts', 'CampaignReports', 'Journeys', 'JourneyReports', 'CreateEmailCampaign', 'CreateAbCampaign', 'CreateSmsCampaign', 'Billing', 'SalesOrders', 'OrderDetail', 'Inventory', 'Products', 'ProductNew', 'DraftOrders', 'CreateDraftOrder', 'EditDraftOrder', 'SalesChannelDetail', 'Coupons', 'Segments', 'CreateJourney', 'CreateCampaign', 'EmailContent', 'Plans', 'Dashboard', 'DashboardDetail', 'DaVinciCopilot', 'Subscribers', 'WholesaleApplications', 'TradeInvoices', 'SettingsUsersPermissions']
const targets = PLACES.map((place) => place.to(':accountId'))
const names = new Set([...NAMES, ...targets.flatMap((to) => (typeof to === 'object' && 'name' in to ? [String(to.name)] : []))])
const paths = new Set(targets.flatMap((to) => (typeof to === 'string' ? [to] : 'path' in to ? [String(to.path)] : [])))

export default createRouter({
  history: createMemoryHistory(),
  routes: [
    ...[...paths].map((path) => ({ path: path.split('?')[0]!, component: {} })),
    ...[...names].map((name) => ({ name, path: `/named/:accountId/${name}`, component: {} })),
    { name: 'SubscriptionDetail', path: '/named/:accountId/SubscriptionDetail/:subscriptionId', component: {} },
    { name: 'ProductEdit', path: '/named/:accountId/ProductEdit/:productId', component: {} },
    ...['CampaignReport', 'JourneyBuilder', 'TicketDetail', 'WholesaleApplicationDetail'].map((name) => ({ name, path: `/named/:accountId/${name}/:id`, component: {} })),
  ],
})
