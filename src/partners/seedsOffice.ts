// The sample partners' own companies: details, team, roles, documents, agreement, themes, sandbox accounts and the
// links they share. The four to sign in as have more to look at; the others have what Maropost's side needs. All made
// up. Pure, see model.ts.

import { localDateKey } from '../utils/localDate.ts'
import type { PartnerApplication } from './applications.ts'
import type { Approval } from './approvals.ts'
import type { AccountStatus, SandboxAccount, TransferStatus } from './accounts.ts'
import type { AgreementVersion, CompanyDetails, PartnerRole, TeamMember } from './office.ts'
import type { Campaign } from './referrals.ts'
import type { CompanyOffice, CompanyStanding } from './seedKit.ts'
import { OTHER_PARTNERS } from './seedsOthers.ts'
import type { PartnerTheme, ThemeStatus } from './themes.ts'

const DEVELOPER: PartnerRole = {
  id: 'developer', name: 'Developer', description: 'Builds apps and themes',
  can: ['dashboard.view', 'apps.view', 'apps.create', 'apps.edit', 'themes.view', 'themes.create', 'themes.edit', 'sandbox.view', 'sandbox.create'],
}
const SALES: PartnerRole = {
  id: 'sales', name: 'Sales', description: 'Refers customers and keeps the profile up to date',
  can: ['dashboard.view', 'referrals.view', 'referrals.create', 'directory.view', 'directory.edit', 'activity.view'],
}
const FINANCE: PartnerRole = {
  id: 'finance', name: 'Finance', description: 'Follows payouts and paperwork',
  can: ['dashboard.view', 'metrics.view', 'documents.view', 'documents.create', 'agreement.view', 'profile.view'],
}

const MB = 1024 * 1024

export function seedOffice(companyId: string, today: Date): CompanyOffice & CompanyStanding {
  const ago = (days: number): string => localDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days))
  const person = (id: string, name: string, site: string, roles: string[], since: number, seen: number | null, more: Partial<TeamMember> = {}): TeamMember => ({
    id, name, email: `${name.split(' ')[0]!.toLowerCase()}@${site}`, admin: false, roles, status: 'Active', since: ago(since), seen: seen === null ? '' : ago(seen), ...more,
  })
  const account = (id: string, name: string, country: string, created: number, transfer: TransferStatus = 'Not started', to = '', on = 0, status: AccountStatus = 'Active'): SandboxAccount =>
    ({ id, name, country, status, created: ago(created), transfer: { status: transfer, to, on: to ? ago(on) : '' } })
  const campaign = (name: string, days: number): Campaign => ({ name, created: ago(days) })
  const signed = (...versions: [issued: number, signedOn: number | null, by?: string][]): AgreementVersion[] =>
    versions.map(([issued, on, by = ''], index) => ({ version: index + 1, issued: ago(issued), signedOn: on === null ? '' : ago(on), signedBy: by })).reverse()
  const theme = (one: Omit<PartnerTheme, 'events' | 'note' | 'stores' | 'live'> & Partial<PartnerTheme>, ...steps: [days: number, status: ThemeStatus, note?: string][]): PartnerTheme => ({
    live: '', note: '', stores: 0, ...one, events: steps.map(([days, status, note]) => ({ date: ago(days), status, ...(note && { note }) })).reverse(),
  })

  switch (companyId) {
    case 'quillmark': return {
      details: {
        legalName: 'Quillmark Labs Inc.', website: 'https://quillmark.example', email: 'accounts@quillmark.example', phone: '+1 416 555 0142',
        address: '48 Spadina Road', city: 'Toronto, ON M5R 2S9', country: 'Canada', taxNumber: '84127 0193 RT0001', bankEnding: '4417',
      },
      team: [
        person('m1', 'Nadia Marchetti', 'quillmark.example', [], 1180, 0, { admin: true }),
        person('m2', 'Theo Lavoie', 'quillmark.example', ['developer'], 940, 0),
        person('m3', 'Grace Omondi', 'quillmark.example', ['developer', 'sales'], 512, 1),
        person('m4', 'Ivo Brandt', 'quillmark.example', ['finance'], 301, 12),
        person('m5', 'Lena Park', 'quillmark.example', ['developer'], 4, null, { status: 'Invited' }),
      ],
      roles: [DEVELOPER, SALES, FINANCE],
      documents: [
        { id: 'd3', name: 'Certificate of insurance 2026.pdf', size: 0.6 * MB, added: ago(88), by: 'Ivo Brandt' },
        { id: 'd2', name: 'Tax form.pdf', size: 0.3 * MB, added: ago(301), by: 'Ivo Brandt' },
        { id: 'd1', name: 'Company registration.pdf', size: 1.2 * MB, added: ago(1178), by: 'Nadia Marchetti' },
      ],
      agreement: signed([1184, 1180, 'Nadia Marchetti'], [222, 219, 'Nadia Marchetti']),
      themes: [
        theme({
          id: '502', name: 'Quayside', industry: 'Food and drink', summary: 'Big pictures and a short way to the cart', look: { hue: 'sky', icon: 'palette' }, picture: 'art:storefront',
          status: 'In review', live: '1.2.0', stores: 61,
          versions: [
            { version: '1.3.0', notes: 'A recipe page, and a menu that stays in view on a phone.', file: { name: 'quayside-1.3.0.zip', size: 18.4 * MB }, sent: ago(3) },
            { version: '1.2.0', notes: 'Faster product pictures.', file: { name: 'quayside-1.2.0.zip', size: 17.9 * MB }, sent: ago(131) },
            { version: '1.1.0', notes: 'Gift cards in the cart.', file: { name: 'quayside-1.1.0.zip', size: 17.2 * MB }, sent: ago(264) },
          ],
        }, [264, 'Submitted', 'Version 1.1.0 sent in'], [260, 'Published', 'Version 1.1.0 is in the theme store'], [131, 'Submitted', 'Version 1.2.0 sent in'], [128, 'Published', 'Version 1.2.0 is in the theme store'], [3, 'Submitted', 'Version 1.3.0 sent in'], [2, 'In review', 'A person is trying it in a sandbox store']),
        theme({
          id: '503', name: 'Fernbank', industry: 'Home and garden', summary: 'Calm pages for furniture and plants', look: { hue: 'green', icon: 'palette' }, picture: 'art:rooms',
          status: 'Changes requested',
          versions: [{ version: '1.0.0', notes: 'First version', file: { name: 'fernbank-1.0.0.zip', size: 22.7 * MB }, sent: ago(7) }],
          note: 'The text over the first picture is hard to read on a phone. Add a darker layer behind it, and give the picture slider a pause button.',
        }, [7, 'Submitted', 'Version 1.0.0 sent in'], [6, 'In review', 'A person is trying it in a sandbox store'], [4, 'Changes requested', 'Maropost asked for changes']),
        theme({
          id: '501', name: 'Harrow', industry: 'Fashion and apparel', summary: 'Lookbooks, size help and quick filters', look: { hue: 'violet', icon: 'palette' }, picture: 'art:lookbook',
          status: 'Published', live: '2.1.0', stores: 148,
          versions: [
            { version: '2.1.0', notes: 'Colours can be chosen from the product list.', file: { name: 'harrow-2.1.0.zip', size: 25.1 * MB }, sent: ago(72) },
            { version: '2.0.0', notes: 'New product page with size help.', file: { name: 'harrow-2.0.0.zip', size: 24.8 * MB }, sent: ago(290) },
          ],
        }, [290, 'Submitted', 'Version 2.0.0 sent in'], [281, 'Published', 'Version 2.0.0 is in the theme store'], [72, 'Submitted', 'Version 2.1.0 sent in'], [66, 'Published', 'Version 2.1.0 is in the theme store']),
      ],
      accounts: [
        account('a5', 'Saltmarsh Surf', 'United States', 2, 'Not started', '', 0, 'Failed'),
        account('a4', 'Juniper Row Florist', 'Canada', 24, 'Invitation sent', 'hannah@juniperrow.example', 1),
        account('a3', 'Northgate Cycles', 'Canada', 17),
        account('a2', 'Quillmark workshop', 'Canada', 640),
        account('a1', 'Copper Kettle Kitchen', 'United States', 96, 'Completed', 'luis@copperkettle.example', 47),
      ],
      campaigns: [campaign('autumn-webinar', 74), campaign('delivery-guide', 201)],
    }

    case 'fennimoor': return {
      details: {
        legalName: 'Fennimoor Studio Ltd', website: 'https://fennimoor.example', email: 'studio@fennimoor.example', phone: '+44 20 7946 0117',
        address: '12 Weavers Yard', city: 'Bristol BS1 4QD', country: 'United Kingdom', taxNumber: 'GB 555 0117 42', bankEnding: '7702',
      },
      team: [
        person('m1', 'Rosalind Fenn', 'fennimoor.example', [], 760, 0, { admin: true }),
        person('m2', 'Callum Moor', 'fennimoor.example', ['sales'], 760, 3),
      ],
      roles: [SALES],
      documents: [{ id: 'd1', name: 'Company registration.pdf', size: 0.9 * MB, added: ago(758), by: 'Rosalind Fenn' }],
      agreement: signed([764, 760, 'Rosalind Fenn'], [6, null]),
      themes: [],
      accounts: [
        account('a2', 'Little Orchard Cider', 'United Kingdom', 26, 'Signed up', 'owen@littleorchard.example', 2),
        account('a1', 'Fennimoor playground', 'United Kingdom', 402),
      ],
      campaigns: [campaign('spring-tasting', 160)],
    }

    case 'pennant-rye': return {
      details: {
        legalName: 'Pennant & Rye Advisory LLC', website: 'https://pennantrye.example', email: 'office@pennantrye.example', phone: '+1 312 555 0188',
        address: '200 West Lake Street', city: 'Chicago, IL 60606', country: 'United States', taxNumber: '36-5550142', bankEnding: '0936',
      },
      team: [person('m1', 'Imogen Rye', 'pennantrye.example', [], 410, 0, { admin: true })],
      roles: [],
      documents: [],
      agreement: signed([414, 410, 'Imogen Rye']),
      wish: { on: ago(4), text: '15% for as long as they stay. Our customers stay for years.' },
      themes: [],
      accounts: [],
      campaigns: [],
    }

    case 'dovetide': return {
      details: { legalName: 'Dovetide Apps', website: 'https://dovetide.example', email: 'hello@dovetide.example', phone: '', address: '', city: '', country: 'Ireland', taxNumber: '', bankEnding: '' },
      team: [person('m1', 'Saoirse Quill', 'dovetide.example', [], 2, 0, { admin: true })],
      roles: [],
      documents: [],
      agreement: signed([2, null]),
      themes: [],
      accounts: [],
      campaigns: [],
    }

    default: return {
      details: other(companyId),
      team: [],
      roles: [],
      documents: [],
      // Signed when it joined. One of them has terms of its own since.
      agreement: [
        ...(companyId === 'hearthside' ? [{ version: 2, issued: ago(90), signedOn: ago(88), signedBy: 'Juno Ashby', terms: { commission: 0.15, months: null } }] : []),
        { version: 1, issued: joined(companyId, ago(30)), signedOn: joined(companyId, ago(30)), signedBy: 'Signed on paper' },
      ],
      // One of them has a theme waiting, so Maropost's queue is not only the partners you can sign in as.
      themes: companyId === 'mosswork'
        ? [theme({
            id: '498', name: 'Lanternlight', industry: 'Health and beauty', summary: 'Soft colours and room for ingredients', look: { hue: 'amber', icon: 'palette' }, picture: 'art:storefront', status: 'Submitted',
            versions: [{ version: '1.0.0', notes: 'First version', file: { name: 'lanternlight-1.0.0.zip', size: 14.2 * MB }, sent: ago(1) }],
          }, [1, 'Submitted', 'Version 1.0.0 sent in'])]
        : [],
      accounts: [],
      campaigns: [],
    }
  }
}

/** A day in the year a partner joined, and before `latest`. */
const joined = (companyId: string, latest: string): string => {
  const day = `${OTHER_PARTNERS.find((one) => one.id === companyId)?.since}-0${(companyId.length % 8) + 1}-${10 + (companyId.charCodeAt(0) % 18)}`
  return day < latest ? day : latest
}

/** The others are paid every month, so what a payout needs is there. One still owes its tax number, for App billing to say so. */
const other = (companyId: string, site = `${companyId.replace(/-/g, '')}.example`): CompanyDetails => ({
  legalName: companyId, website: `https://${site}`, email: `hello@${site}`, phone: '',
  address: '1 Sample Street', city: 'Toronto', country: 'Canada', taxNumber: companyId === 'paper-lantern' ? '' : '000 000 000', bankEnding: '0000',
})

/** Who asked to become a partner lately, each for a person to look at: one would like other terms, one writes from another address, one has a website with another name. */
export function seedApplications(today: Date): PartnerApplication[] {
  const ago = (days: number): string => localDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days))
  return [
    {
      id: 'gable-and-main', types: ['agency'], regions: ['North America'], industries: ['Retail', 'E-commerce'], name: 'Marguerite Oduya', email: 'marguerite@gableandmain.example', business: 'Gable & Main', country: 'United States',
      address: '410 Alder Street', city: 'Portland, OR 97204', phone: '+1 503 555 0164', website: 'https://gableandmain.example', terms: false, wish: '10% from the first customer. We bring about ten stores a year.', applied: ago(1), status: 'Waiting', note: '',
    },
    {
      id: 'parcel-and-pine', types: ['app'], regions: ['Europe'], industries: ['Technology', 'E-commerce'], name: 'Joren Vos', email: 'joren@mailbox.example', business: 'Parcel & Pine', country: 'Germany',
      address: 'Lindenweg 8', city: '10437 Berlin', phone: '', website: 'https://parcelandpine.example', terms: true, applied: ago(4), status: 'Waiting', note: '',
    },
    {
      id: 'tidewell-consulting', types: ['advisor', 'agency'], regions: ['Asia Pacific'], industries: ['Professional services'], name: 'Keira Tan', email: 'keira@keiratan.example', business: 'Tidewell Consulting', country: 'Australia',
      address: '27 Wharf Road', city: 'Brisbane QLD 4000', phone: '+61 7 5550 0110', website: 'https://keiratan.example', terms: true, applied: ago(9), status: 'Waiting', note: '',
    },
  ]
}

/** What takes two people, newest first: one of each kind waits. Askwell Chat could not wait, so it starts frozen, and Stonecrop Studio starts suspended (`seedRecord`). */
export function seedApprovals(today: Date): Approval[] {
  const ago = (days: number): string => localDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days))
  return [
    {
      id: 'a7', what: 'suspend', companyId: 'fennimoor', appId: '', by: 'odile', on: ago(1), stops: false, urgent: false,
      why: 'Two merchants were handed a store without the owner’s login.',
      fix: 'Give both merchants the owner’s login, and tell us how you hand over a store from now on.',
    },
    {
      id: 'a4', what: 'freeze', companyId: 'quillmark', appId: '1043', by: 'odile', on: ago(1), stops: true, urgent: false,
      why: 'Gift messages from one store came out on another store’s cards. Two stores told us.',
      fix: 'Keep each store’s messages apart, and tell us how you checked it.',
    },
    {
      // Of one whose portal can be opened, to play it to the end: it signs these, and not the standard ones.
      id: 'a6', what: 'terms', companyId: 'dovetide', appId: '', terms: { share: 0.05 }, by: 'odile', on: ago(1), stops: false, urgent: false, why: 'It builds for Maropost only, and its first app is ready this spring.', fix: '',
    },
    {
      id: 'a3', what: 'freeze', companyId: 'ternbridge', appId: '1030', by: 'odile', on: ago(2), stops: true, urgent: true,
      why: 'The chat showed a shopper somebody else’s orders. One store told us.',
      fix: 'Show an order only to the shopper who placed it.',
    },
    {
      id: 'a5', what: 'suspend', companyId: 'stonecrop', appId: '', by: 'ansel', on: ago(12), stops: false, urgent: false,
      why: 'Its page shows stores that another agency built.',
      fix: 'Take out every store that is not yours.',
      answer: { as: 'Approved', by: 'odile', on: ago(12), note: '' },
    },
    {
      id: 'a2', what: 'freeze', companyId: 'brindle', appId: '1012', by: 'odile', on: ago(46), stops: false, urgent: false,
      why: 'Shoppers get no request for a review any more.',
      fix: 'Send the requests again.',
      answer: { as: 'Declined', by: 'ansel', on: ago(45), note: 'One store had switched them off itself.' },
    },
    {
      id: 'a1', what: 'freeze', companyId: 'hollowmere', appId: '1026', by: 'ansel', on: ago(81), stops: false, urgent: false,
      why: 'It told a store to order ten times what it needs.',
      fix: 'Show how each number was worked out.',
      answer: { as: 'Withdrawn', by: 'ansel', on: ago(81), note: '' },
    },
  ]
}
