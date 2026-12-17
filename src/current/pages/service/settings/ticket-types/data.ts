export interface TypeRow {
  id: number
  name: string
  description: string
}

export const typeRows: TypeRow[] = [
  'Technical Support',
  'Service Request',
  'Pricing',
  'Payment',
  'Product Enquiry',
  'Return',
  'Refund',
  'Incident',
].map((name, i) => ({ id: i + 1, name, description: '' }))
