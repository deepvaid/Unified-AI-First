import type { Contact } from '@/stores/useContacts'
import type { CsvColumn } from '@/utils/exportCsv'

/** A contact in an exported file: the same columns from the Contacts page and from Da Vinci. */
export const contactCsvColumns: CsvColumn<Contact>[] = [
  { title: 'First Name', value: 'firstName' },
  { title: 'Last Name', value: 'lastName' },
  { title: 'Email', value: 'email' },
  { title: 'Phone', value: 'phone' },
  { title: 'Company', value: (r) => r.company ?? '' },
  { title: 'Location', value: 'location' },
  { title: 'Status', value: 'status' },
  { title: 'Score', value: 'score' },
  { title: 'Tags', value: (r) => r.tags.join('; ') },
  { title: 'Revenue', value: 'revenue' },
  { title: 'Orders', value: 'orders' },
  { title: 'Last Active', value: 'lastActive' },
  { title: 'Created', value: 'createdAt' },
]
