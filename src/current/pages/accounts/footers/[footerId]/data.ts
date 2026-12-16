// A footer's details (docs/current-app/specs/footer-edit.md): the footer an address names, the
// editor-type chip's words, and its four preference pages: the details card's label, the inline
// form's select label (live writes "Manage Subscriptions Page" in one and "Select Manage
// Subscription Page" in the other) and the page each is set to. Pure TS.
import { footerRows, type FooterRow } from '../data'

/** The footer a `:footerId` names; Footer Management's rows are the account's footers. */
export function findFooter(id: string): FooterRow {
  return footerRows.find((row) => String(row.id) === id) ?? footerRows[0]!
}

/** The details card's chip, as live words the editor type there. */
export const EDITOR_CHIP: Record<FooterRow['editorType'], string> = {
  'Drag & Drop': 'Drag and Drop',
  WYSIWYG: 'WYSIWYG',
}

export interface PreferencePage {
  key: string
  label: string
  selectLabel: string
  value: string
  /** The select's options (live's list was not opened). */
  options: string[]
}

export const PREFERENCE_PAGES: PreferencePage[] = [
  { key: 'unsubscribe', label: '1-Click Unsubscribe Page', selectLabel: 'Select 1-Click Unsubscribe Page', value: 'Default', options: ['Default'] },
  { key: 'spam', label: 'Report Spam Page', selectLabel: 'Select Report Spam Page', value: 'Default', options: ['Default'] },
  { key: 'subscriptions', label: 'Manage Subscriptions Page', selectLabel: 'Select Manage Subscription Page', value: 'Not Required', options: ['Not Required', 'Default'] },
  { key: 'profile', label: 'Edit Profile Page', selectLabel: 'Select Edit Profile Page', value: 'Not Required', options: ['Not Required', 'Default'] },
]

/** What a preference page set to this shows: its eye button is dimmed. */
export const NOT_REQUIRED = 'Not Required'
