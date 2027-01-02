import { emptyRecords, subCompany } from '../../b2b/accounts.ts'
import { companiesOf } from '../../b2b/companies.ts'
import type { Company } from '../../b2b/companies.ts'
import type { TradeApplication } from '../../b2b/applications.ts'
import { issueInvoice, shiftDay, termsLabels } from '../../b2b/invoices.ts'
import { defaultReminders } from '../../b2b/reminders.ts'
import { TRADE_ORDER_TAG } from '../../b2b/settings.ts'
import { fastOrderingSamples } from './fastOrderingSamples.ts'
import { money, toDecimal } from '../../maropay/money.ts'
import type { Order } from '../../stores/useCommerce.ts'

/** Build the sample orders and invoices together so links and totals always agree. */
export function tradeHistory(tradeApplications: TradeApplication[], today: string) {
  const parent = companiesOf(tradeApplications)[0]!
  const channelId = parent.channelId
  const parts = channelId === 'torqline-demo'
  const tradeCompanies = emptyRecords()
  const tradeOrders: Order[] = []
  const founder = tradeApplications.find(app => app.id === parent.applicationId)!.applicant
  const admin = founder.firstName + ' ' + founder.lastName
  // The parts store charges sales tax. This business sells on what it buys, and sent its certificate when it applied.
  const application = tradeApplications.find(app => app.id === parent.applicationId)!
  const certificate = parts && application.documents?.find(({ kind }) => kind === 'resale-certificate')
  if (certificate) {
    const checked = { by: application.decision?.by ?? admin, at: application.decision?.at ?? parent.createdAt }
    tradeCompanies.tax = { [parent.id]: { exempt: true, tax: 'Sales tax', certificate, reason: 'resale', number: '25-118406', ...checked } }
    tradeCompanies.history.push({ companyId: parent.id, ...checked, text: `Buys without tax, by ${certificate.name}` })
  }
  tradeCompanies.terms[parent.id] = { paymentTerms: 'net30', creditLimit: parts ? 10000 : 3000 }

  function addUser(company: Company, name: string, email: string) {
    const user = { id: 'user-' + company.id, companyId: company.id, name, email, addedBy: admin, source: 'storefront' as const }
    tradeCompanies.users.push(user)
    return user
  }

  function shop(city: string, line1: string, postalCode: string, creditLimit: number): Company {
    const address = { ...parent.address, city, line1, postalCode }
    const location = subCompany(parent, parent.id + '-' + postalCode, 'Northside ' + city, address, parent.taxId, parent.createdAt)!
    tradeCompanies.locations.push(location)
    tradeCompanies.terms[location.id] = { creditLimit, paymentTerms: 'net30' }
    return location
  }

  function purchase(company: Company, buyer: { name: string; email: string }, id: number, daysAgo: number, qty: number, paid = false, older?: { number: string; part: number }) {
    const issued = shiftDay(today, -daysAgo)
    // What the company pays today: the brake pads' $64.99 less the Wholesale list's 25%, and the candy tub's own price.
    const price = money(parts ? 4874 : 3150, 'USD')
    const amount = money(price.amount * qty, 'USD')
    const invoice = issueInvoice(tradeCompanies.invoices, {
      channelId, companyId: company.id, orderId: id, amount, issued, terms: daysAgo > 15 ? 'net15' : 'net30',
    })
    if (paid) invoice.receipt = { date: shiftDay(issued, 7), method: 'Bank transfer' }
    // From before the others, and only partly paid.
    if (older) Object.assign(invoice, { number: older.number, payments: [{ number: 'PAY-0996', date: shiftDay(issued, 21), method: 'Bank transfer', amount: money(older.part, 'USD'), by: 'Dana Whitlock', reference: 'NSD DEC' }] })
    tradeCompanies.invoices.push(invoice)
    const address = { ...company.address, name: buyer.name }
    const product = parts ? 'Ceramic brake pads' : 'Sour raspberry hearts'
    const sku = parts ? 'TQ-BRK-4471' : 'HV-31101'
    tradeOrders.push({
      id, orderNumber: '#' + id, companyId: company.id, channelId, channelType: 'web_store',
      salesChannel: parts ? 'Torqline Auto Parts' : 'Hallonvik Candy',
      customer: { name: buyer.name, email: buyer.email, avatar: buyer.name.split(' ').map(part => part[0]).join('') },
      city: address.city, region: address.region, country: address.country, phone: '—',
      shippingAddress: address, billingAddress: { ...address }, itemCount: qty,
      subtotal: toDecimal(amount), shipping: '0.00', total: toDecimal(amount), currency: amount.currency,
      status: 'Completed', fulfillmentStatus: 'Shipped', fulfillmentStage: 'Shipped', fulfilledFromLocation: 'Main Warehouse - FL',
      paymentStatus: paid ? 'Paid' : 'Pending', paymentMethod: 'Pay on account (' + termsLabels[invoice.terms] + ')', paidOutside: true,
      paymentReference: invoice.number, paymentCapturedAt: invoice.receipt?.date ?? null,
      trackingNumber: null, courier: null, date: issued, notes: null, poNumber: 'PO-' + id, tags: [TRADE_ORDER_TAG],
      lineItems: [{ product, sku, qty, price: toDecimal(price), status: 'Shipped', coupon: null, discountPct: 0, ...(parts && { priceList: { title: 'Wholesale pricing', pct: 25, usualPrice: '64.99' } }) }],
      timeline: [{ id: 1, kind: 'event', text: 'Order placed on account', date: issued }],
    })
  }

  if (parts) {
    addUser(parent, 'Avery Keene', 'avery.keene@example.com')
    const dublin = shop('Dublin', '6200 Sawmill Road', '43017', 5000)
    const westerville = shop('Westerville', '385 North State Street', '43082', 4000)
    purchase(dublin, addUser(dublin, 'Luis Salgado', 'luis.salgado@example.com'), 64001, 22, 8, true)
    purchase(parent, { name: admin, email: founder.email }, 64002, 19, 15)
    purchase(westerville, addUser(westerville, 'Eden Rowe', 'eden.rowe@example.com'), 64003, 4, 10)
    purchase(dublin, { name: 'Luis Salgado', email: 'luis.salgado@example.com' }, 64000, 52, 6, false, { number: 'INV-0987', part: 15000 })
    tradeCompanies.reminders = { ...defaultReminders, on: true }
    // Luis may order up to an amount; above it, his order waits for the company's admin.
    const luis = tradeCompanies.users.find(({ companyId }) => companyId === dublin.id)!
    tradeCompanies.buyerRules = { [luis.id]: { asks: 'over', order: 1000, month: 4000, rights: ['account', 'quotes', 'repeat'] } }
    tradeCompanies.approvals = [{
      id: 'request-1', number: 'REQ-1001', channelId, companyId: dublin.id, buyer: { id: luis.id, name: luis.name, email: luis.email }, status: 'Waiting', askedAt: shiftDay(today, -1) + 'T13:25:00Z', poNumber: 'DUB-1051',
      note: 'For the fleet contract, it starts on Monday.', why: 'It comes to more than the $1,000.00 you can order at once.',
      lines: [{ productId: 4001, variantId: 400101, name: 'Ceramic Brake Pads, Truck & SUV', option: 'Front', sku: 'TQ-BRK-4471', qty: 16, price: '48.74' }, { productId: 4003, variantId: 400301, name: 'Coated Brake Rotor, Truck & SUV', option: 'Front', sku: 'TQ-BRK-5171', qty: 8, price: '59.99' }],
    }]
    tradeCompanies.sales = { [parent.id]: { id: 'user-7', name: 'James Okafor' } }
    // Ready to switch on: the coated rotors, for workshops only.
    tradeCompanies.access = [{ id: 1, title: 'Workshop range', mode: 'private', productIds: [4003, 4004], collections: [], status: 'Draft', audienceAttribute: 'Customer Group', audienceOperator: 'Equal', audienceValue: 'Wholesale', customers: [] }]
    Object.assign(tradeCompanies, fastOrderingSamples(parent, dublin, today))
    // Avery buys for two businesses with one login: Northside, and this one, which pays the usual prices and sales tax.
    const own: Company = {
      id: 'co-clintonville', channelId, name: 'Clintonville Auto Care', legalName: 'Clintonville Auto Care LLC', tradingName: 'Clintonville Auto Care',
      taxId: '31-5550476', type: 'company', industry: 'Repair shop', website: '', customerGroup: 'VIP', createdAt: shiftDay(today, -12) + 'T15:20:00Z',
      address: { ...parent.address, line1: '3391 Indianola Avenue', postalCode: '43202' },
    }
    tradeCompanies.locations.push(own)
    tradeCompanies.users.push({ id: 'user-' + own.id, companyId: own.id, name: 'Avery Keene', email: 'avery.keene@example.com', addedBy: application.decision?.by ?? admin, source: 'merchant' })
    tradeCompanies.admins[own.id] = 'user-' + own.id
    tradeCompanies.history.push({ companyId: own.id, by: application.decision?.by ?? admin, at: own.createdAt, text: 'Added in the admin' })
  } else {
    addUser(parent, 'Elsa Norberg', 'elsa.norberg@example.com')
    purchase(parent, { name: admin, email: founder.email }, 68001, 6, 20)
  }
  return { tradeApplications, tradeCompanies, tradeOrders }
}
