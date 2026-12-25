// Who an account's emails and texts come from, until the merchant writes something else: an account
// someone signed up for sends in its own name, from its owner's address.
//
// Pure: node:test loads it (tests/marketing/ownCampaigns.test.ts).

import type { Account } from '../stores/useAccounts'

export interface Sender {
  name: string
  email: string
  replyTo: string
  /** The postal address an email has to carry; empty until the merchant writes it. */
  address: string
  brands: string[]
}

const DEMO: Sender = {
  name: 'Maropost Store',
  email: 'hello@maropoststore.com',
  replyTo: 'support@maropoststore.com',
  address: '100 King St, Sydney NSW 2000',
  brands: ['Maropost', 'Storefront Co', 'Wholesale Division'],
}

export const senderOf = ({ name, owner }: Pick<Account, 'name' | 'owner'>): Sender =>
  owner ? { name, email: owner.email, replyTo: owner.email, address: '', brands: [name] } : DEMO
