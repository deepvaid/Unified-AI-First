// Sample data for Retail › Payments: fictional locations, their Stripe mapping and the manual
// payment methods. Deterministic; no live row, key or account id.

/** The sales channel the live page carries in its address (`?salesChannelId=2`). */
export const SALES_CHANNEL_QUERY = 'salesChannelId=2&page=1'

export interface PaymentLocation {
  id: number
  name: string
  address: string
  /** The Stripe location it is mapped to; null when it is not mapped. */
  stripeLocation: string | null
}

export const paymentLocations: PaymentLocation[] = [
  { id: 301, name: 'Harbour Street Store', address: '12 Quay Lane, Brisbane, QLD, 4000, AU', stripeLocation: null },
  { id: 302, name: 'Marlow Square Store', address: '48 Marlow Square, Sydney, NSW, 2000, AU', stripeLocation: 'Marlow Square' },
  { id: 303, name: 'Elm Court Outlet', address: '7 Elm Court, Melbourne, VIC, 3000, AU', stripeLocation: 'Elm Court' },
  { id: 304, name: 'Northgate Pop-up', address: '3 Northgate Road, Perth, WA, 6000, AU', stripeLocation: null },
]

export interface ManualMethod {
  id: number
  name: string
  type: string
  /** The contact list it is limited to; null shows "N/A". */
  contactList: string | null
  status: string
}

export const manualMethods: ManualMethod[] = [
  { id: 41, name: 'Direct Deposit', type: 'Bank Deposit', contactList: 'Wholesale Customers', status: 'Active' },
  { id: 42, name: 'Pay at Counter', type: 'Others', contactList: null, status: 'Active' },
]

export const PAYMENT_TYPES: string[] = ['Bank Deposit', 'Bank Cheque', 'Others']
export const METHOD_STATUSES: string[] = ['Active', 'Inactive']
export const CONTACT_LISTS: string[] = ['Wholesale Customers', 'VIP Members', 'Newsletter Subscribers', 'Trade Accounts']
