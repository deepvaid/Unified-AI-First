import { ago, liveDateTime } from '../../../kit/seed'

export const EDITOR_TYPES: string[] = ['All Editor Types', 'Drag & Drop', 'HTML Code Editor', 'WYSIWYG']
export const PAGE_TYPES: string[] = [
  'All Page Types',
  'Manage Subscriptions',
  'Confirm Subscription',
  'Edit Profile',
  '1-Click Unsubscribe',
  'Report Spam',
  'Thank You Page',
]

export interface PageRow {
  id: number
  name: string
  editorType: string
  pageType: string
  updatedAt: string
  createdAt: string
}

const SAMPLES: [string, string, string][] = [
  ['Manage My Preferences', 'Drag & Drop', 'Manage Subscriptions'],
  ['Confirm Your Subscription', 'WYSIWYG', 'Confirm Subscription'],
  ['Update Your Profile', 'Drag & Drop', 'Edit Profile'],
  ['Unsubscribe in One Click', 'HTML Code Editor', '1-Click Unsubscribe'],
  ['Report This Email', 'WYSIWYG', 'Report Spam'],
  ['Thanks for Subscribing', 'Drag & Drop', 'Thank You Page'],
]

// Fictional sample pages: live's account has none (see Deviations in the spec).
export const pageRows: PageRow[] = SAMPLES.map(([name, editorType, pageType], i) => ({
  id: i + 1,
  name,
  editorType,
  pageType,
  updatedAt: liveDateTime(ago(1 + i * 4, 0)),
  createdAt: liveDateTime(ago(30 + i * 9, 0)),
}))

export const REDIRECTS: string[] = ['Default']
