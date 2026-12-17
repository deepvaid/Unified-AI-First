// All Contacts' rows: 750 sample people, the live count. Fictional (kit/seed.ts), newest first.
import { ago, liveDateTime, person } from '../../../kit/seed'

export interface ContactRow {
  id: number
  name: string
  email: string
  phone: string
  createdAt: string
  updatedAt: string
}

export const CONTACT_TOTAL = 750

/** The first rows of the list are the account's best customers, with full records and order histories. */
export const TOP_CONTACTS = 7

export const contactRows: ContactRow[] = Array.from({ length: CONTACT_TOTAL }, (_, i) => {
  const p = person(i)
  return {
    id: p.id,
    // Live shows "Guest Customer" for a guest checkout and "--" for a contact with no name or phone.
    // The first rows are the account's best customers (TOP_CONTACTS): always a full record.
    name: i >= TOP_CONTACTS && i % 9 === 4 ? 'Guest Customer' : i >= TOP_CONTACTS && i % 23 === 0 ? '--' : p.name,
    email: p.email,
    phone: i >= TOP_CONTACTS && i % 13 === 7 ? '--' : p.phone,
    createdAt: liveDateTime(ago(i * 1.3 + 2, i * 17)),
    updatedAt: liveDateTime(ago(i * 0.4, i * 11)),
  }
})

/** The account's lists, for the Import dialog's "Select List". */
export const CONTACT_LISTS = ['Newsletter', 'VIP customers', 'Spring sale 2026', 'Store sign-ups']

/** A file on the account's SFTP server, for the FTP Import method. */
export const SFTP_FILES = ['contacts_export_2026-12-01.csv', 'store_signups_2026-11.txt']
