// Acquisition Forms' sample rows. The live account has none; these follow the older field notes
// (docs/rebuild/acquisition-forms/AUDIT.md §4.1), with today's columns.
import { ago, liveDateTime } from '../../../../kit/seed'

export type FormStatus = 'Active' | 'Paused' | 'Draft'
export interface FormRow {
  id: number
  name: string
  formType: 'Drag and Drop' | 'Legacy'
  status: FormStatus
  updatedAt: string
  createdAt: string
}

const NAMES: [string, FormRow['formType'], FormStatus][] = [
  ['First order discount', 'Drag and Drop', 'Active'],
  ['Newsletter footer signup', 'Drag and Drop', 'Active'],
  ['Exit intent: 10% off', 'Drag and Drop', 'Paused'],
  ['Welcome coupon', 'Drag and Drop', 'Active'],
  ['Spring sale popup', 'Legacy', 'Paused'],
  ['Join the club', 'Drag and Drop', 'Draft'],
]

export const formRows: FormRow[] = NAMES.map(([name, formType, status], i) => ({
  id: 3001 + i,
  name,
  formType,
  status,
  updatedAt: liveDateTime(ago(2 + i * 3, 25)),
  createdAt: liveDateTime(ago(30 + i * 9, 140)),
}))
