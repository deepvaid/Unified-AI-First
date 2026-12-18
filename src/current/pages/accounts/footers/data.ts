// Footer Management's one row: the built-in default footer, as live shows it.
import { ago } from '../../../kit/seed'

export interface FooterRow {
  id: number
  name: string
  isDefault: boolean
  editorType: 'Drag & Drop' | 'WYSIWYG'
  updatedAt: Date
  createdAt: Date
}

export const footerRows: FooterRow[] = [
  { id: 1, name: 'Default Footer', isDefault: true, editorType: 'Drag & Drop', updatedAt: ago(131, 0), createdAt: ago(131, 0) },
]
