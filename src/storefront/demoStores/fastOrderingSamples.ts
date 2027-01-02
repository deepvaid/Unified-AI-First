// What the parts store's buyers have saved, asked for and scheduled, and the orders that came by email, as of `today`.
// Made the same way on every load (tradeHistory.ts).

import type { CompanyRecords } from '../../b2b/accounts.ts'
import type { Company } from '../../b2b/companies.ts'
import { shiftDay } from '../../b2b/invoices.ts'

/** A product of the parts store by its number there, and the choice bought. */
const part = (product: number, qty: number, choice?: number) => ({ productId: 4000 + product, qty, ...(choice && { variantId: (4000 + product) * 100 + choice }) })

export function fastOrderingSamples(parent: Company, dublin: Company, today: string): Pick<CompanyRecords, 'lists' | 'quotes' | 'repeats' | 'fields' | 'own' | 'inbox'> {
  const at = (daysAgo: number, time: string) => `${shiftDay(today, -daysAgo)}T${time}:00Z`
  const nina = { name: 'Nina Kowalski', email: 'nina.kowalski@example.com' }
  const luis = { name: 'Luis Salgado', email: 'luis.salgado@example.com' }
  const pads = { productId: 4001, variantId: 400101, name: 'Ceramic Brake Pads, Truck & SUV', option: 'Front', sku: 'TQ-BRK-4471', price: '48.74' }
  const rotors = { productId: 4003, variantId: 400301, name: 'Coated Brake Rotor, Truck & SUV', option: 'Front', sku: 'TQ-BRK-5171', price: '59.99' }
  const carPads = { productId: 4002, variantId: 400201, name: 'Ceramic Brake Pads, Car & Crossover', option: 'Front', sku: 'TQ-BRK-4481', price: '37.49' }
  return {
    lists: [
      { id: 'list-1', companyId: parent.id, name: 'Brake job, trucks', by: nina.email, byName: nina.name, shared: true, updatedAt: at(20, '13:10'), usedAt: at(5, '09:30'), lines: [part(1, 4, 1), part(1, 4, 2), part(3, 2, 1), part(11, 12)] },
      { id: 'list-2', companyId: parent.id, name: 'Oil changes', by: nina.email, byName: nina.name, shared: true, updatedAt: at(12, '08:45'), lines: [part(5, 48), part(6, 24), part(10, 20, 2)] },
      { id: 'list-3', companyId: parent.id, name: 'Front counter', by: nina.email, byName: nina.name, shared: false, updatedAt: at(30, '16:00'), lines: [part(16, 6, 4), part(20, 4)] },
    ],
    quotes: [
      { id: 'quote-1', number: 'Q-1003', channelId: parent.channelId, companyId: dublin.id, buyer: luis, status: 'Requested', askedAt: at(1, '15:20'), note: 'We are fitting out six vans before the end of the month. What can you do on this many?', own: { 'field-needed': shiftDay(today, 21) }, lines: [{ ...pads, qty: 24 }, { ...rotors, qty: 10 }] },
      { id: 'quote-2', number: 'Q-1002', channelId: parent.channelId, companyId: parent.id, buyer: nina, status: 'Sent', askedAt: at(6, '10:05'), sentAt: at(5, '14:40'), sentBy: 'Dana Whitlock', validUntil: shiftDay(today, 9), note: 'For the spring service campaign.', reply: 'Happy to. This price holds if it goes out as one delivery.', lines: [{ ...pads, qty: 30, offer: '44.50' }, { ...carPads, qty: 24, offer: '34.00' }] },
      { id: 'quote-3', number: 'Q-1001', channelId: parent.channelId, companyId: parent.id, buyer: nina, status: 'Declined', askedAt: at(40, '11:30'), sentAt: at(39, '09:15'), sentBy: 'Dana Whitlock', validUntil: shiftDay(today, -25), closedAt: at(36, '12:00'), closedBy: 'buyer', reason: 'We found enough in our own stock.', note: '', lines: [{ ...rotors, qty: 12, offer: '56.00' }] },
    ],
    repeats: [
      { id: 'repeat-1', companyId: parent.id, name: 'Shop oil and filters', by: nina.email, byName: nina.name, rhythm: '2-weeks', lines: [part(5, 24), part(10, 12, 2)], next: shiftDay(today, 4), day: Number(shiftDay(today, 4).slice(8)), poNumber: 'NTB-OIL', ask: false, status: 'Active', orders: [] },
    ],
    fields: [
      { id: 'field-territory', label: 'Sales territory', on: 'company', type: 'choice', options: ['North', 'East', 'South', 'West'], buyer: false, required: false },
      { id: 'field-bays', label: 'Service bays', on: 'company', type: 'number', options: [], buyer: true, required: false },
      { id: 'field-job', label: 'Job number', on: 'order', type: 'text', options: [], buyer: true, required: false },
      { id: 'field-needed', label: 'Needed by', on: 'quote', type: 'date', options: [], buyer: true, required: false },
    ],
    own: { [parent.id]: { 'field-territory': 'North', 'field-bays': '8' } },
    inbox: [
      { email: { id: 'mail-1', from: luis, at: at(1, '14:42'), subject: 'Order for Dublin', body: 'Hi team,\n\nPlease send these to Dublin:\n\n10 x TQ-BRK-4471\n24 x TQ-FLT-2105\n6 x DOT 4 brake fluid\n\nPO DUB-1052\n\nThanks,\nLuis' } },
      { email: { id: 'mail-2', from: nina, at: at(1, '12:15'), subject: 'Parts for this week', body: 'Morning! We’re low on front ceramic pads for trucks, can you send 8 sets, plus a dozen 22 inch wipers and 2 AGM batteries. And 2 truck rotors.\n\nPO number is NTB-778.\n\nNina' } },
      { email: { id: 'mail-3', from: { name: 'Riverside Garage', email: 'orders@riverside-garage.example' }, at: at(2, '18:30'), subject: 'need parts asap', body: 'Need 5 cabin filters and 2 standard batteries asap. Same as last time.' } },
    ],
  }
}
