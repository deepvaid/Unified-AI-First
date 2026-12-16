// Sample users for Users & permissions: fictional (person() from the kit), 29 of them as live holds.
import { person } from '../../../kit/seed'

export interface UserRow {
  id: number
  email: string
  access: string[]
  role: 'Admin' | 'User'
}

export const userRows: UserRow[] = Array.from({ length: 29 }, (_, i) => ({
  id: i + 1,
  email: i === 0 ? 'admin@example.com' : person(i).email,
  access: ['Marketing', 'Service', 'Commerce'],
  role: i === 0 ? 'Admin' : 'User',
}))

export const ACCESS_ICON: Record<string, string> = {
  Marketing: 'send',
  Service: 'message-circle',
  Commerce: 'shopping-cart',
}

export interface PermissionOption {
  label: string
  kind: 'radio' | 'check'
  choices: string[]
  /** The choice selected at first (radio) or the choices checked (check). */
  selected: string[]
}
export interface PermissionRow {
  label: string
  options?: PermissionOption
}
export interface PermissionTab {
  key: string
  label: string
  /** The "Provide … Cloud Access" toggle at the top, and whether it starts on. */
  master?: { label: string; on: boolean }
  rows: PermissionRow[]
}

const full = (choices: string[]): PermissionOption => ({ label: '', kind: 'radio', choices, selected: [choices[0]!] })

export const permissionTabs: PermissionTab[] = [
  {
    key: 'general', label: 'General',
    rows: [
      { label: 'Accounts and Users', options: full(['Full Access', 'View Only']) },
      { label: 'DNS Setup' },
      { label: 'Audience (Contacts)', options: { label: '', kind: 'check', choices: ['Download contacts list'], selected: ['Download contacts list'] } },
    ],
  },
  {
    key: 'marketing', label: 'Marketing',
    master: { label: 'Provide Marketing Cloud Access', on: false },
    rows: [
      { label: 'Campaigns', options: full(['Full Access', 'Schedule and Send Only', 'Requires Approval to Access']) },
      { label: 'Content', options: full(['Drag And Drop - Normal User', 'Drag And Drop - Admin User']) },
      { label: 'Reports', options: { label: '', kind: 'check', choices: ['Create', 'Download'], selected: ['Create', 'Download'] } },
      { label: 'Survey' }, { label: 'Automation' }, { label: 'Forms' }, { label: 'Relational Tables' },
      { label: 'Mobile' }, { label: 'Push Notification' }, { label: 'Coupon Codes' }, { label: 'FTP' },
    ],
  },
  {
    key: 'service', label: 'Service',
    master: { label: 'Provide Service Cloud Access', on: false },
    rows: [{ label: 'Tickets', options: full(['Full Access', 'View Only']) }, { label: 'Support Email' }],
  },
  {
    key: 'commerce', label: 'Commerce',
    rows: [{ label: 'Commerce Cloud', options: full(['Full Access']) }],
  },
  {
    key: 'retail', label: 'Retail',
    master: { label: 'Provide Retail Cloud Access', on: true },
    rows: [{ label: 'Point of Sale' }],
  },
]
