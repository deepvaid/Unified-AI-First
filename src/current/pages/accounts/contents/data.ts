// Email Content's rows: 51 sample contents, named as live names them (docs/current-app/specs/email-content.md).
import { ago, liveDateTime } from '../../../kit/seed'

export type EditorType = 'Drag & Drop' | 'WYSIWYG' | 'HTML Code Editor' | 'Pull from URL'
export interface ContentRow {
  id: number
  name: string
  editorType: EditorType
  updatedAt: string
  createdAt: string
}

const EVENTS = [
  'pos_draft_checkout', 'pos_receipt', 'order_quote', 'order_confirmation', 'gift_card_refund',
  'gift_card_redemption', 'order_shipped', 'order_cancelled', 'password_reset', 'welcome_email',
  'abandoned_cart', 'subscription_renewal', 'return_label',
]
const TYPES: EditorType[] = ['Drag & Drop', 'Drag & Drop', 'Drag & Drop', 'WYSIWYG', 'Drag & Drop', 'HTML Code Editor', 'Drag & Drop', 'Pull from URL']

export const contentRows: ContentRow[] = Array.from({ length: 51 }, (_, i) => ({
  id: 7000 + i,
  name: `Email Content for ${EVENTS[i % EVENTS.length]} - Sales Channel ${(i % 2) + 1}`,
  editorType: TYPES[i % TYPES.length]!,
  updatedAt: liveDateTime(ago(i * 2 + 1, 30 + i * 7)),
  createdAt: liveDateTime(ago(i * 3 + 8, 200 + i * 11)),
}))

/** The live type select, in its order. */
export const TYPE_OPTIONS = ['All', 'Drag & Drop', 'WYSIWYG', 'HTML Code Editor', 'Pull from URL'] as const
export type TypeOption = (typeof TYPE_OPTIONS)[number]
