// The sample email of an Email Content (docs/current-app/specs/email-content-editor.md): its copy,
// shared by the content page's Preview card and the drag-and-drop editor. A transactional order
// email with its Liquid and merge tags shown as text, as live shows them. Pure TS.
import { contentRows, type ContentRow, type EditorType } from '../data'

/** The content a `:contentId` names; the list's sample rows are the account's contents. */
export function findContent(id: string): ContentRow | undefined {
  return contentRows.find((row) => String(row.id) === id)
}

/** The folder of the editor a content opens in, after its editor type (live `/contents/<slug>/:id`). */
export const EDITOR_SLUG: Record<EditorType, string> = {
  'Drag & Drop': 'drag_and_drop_beta',
  WYSIWYG: 'wysiwyg',
  'HTML Code Editor': 'html',
  'Pull from URL': 'pull_from_url',
}

export const EMAIL_TITLE = 'Complete your order'
export const EMAIL_INTRO = 'Your order is ready for checkout. Review the details below and pay online.'
export const EMAIL_CLOSING = 'If you have questions, contact the store that sent you this email.'

/** A line of text whose merge tags are bold, as the footer sets them. */
export type TaggedLine = { text: string; strong?: boolean }[]

export const FOOTER_SENT_TO: TaggedLine = [
  { text: 'This email was sent to ' },
  { text: '{{contact.email}}', strong: true },
  { text: ' by ' },
  { text: '{{campaign.from_email}}', strong: true },
]
export const FOOTER_ADDRESS = '{{campaign.address}}'
export const FOOTER_LINKS = ['1-Click Unsubscribe', 'Report Spam'] as const
