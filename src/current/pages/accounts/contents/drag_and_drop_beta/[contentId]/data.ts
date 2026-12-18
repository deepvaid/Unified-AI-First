// The drag-and-drop editor's fixed parts (docs/current-app/specs/email-content-editor.md): the
// side panel's palette and row layouts, and the sample email on the canvas: one row holding two
// HTML blocks, the blue header and the order summary, their Liquid tags shown as text as live
// shows them. Pure TS.
import { EMAIL_CLOSING, EMAIL_INTRO, EMAIL_TITLE } from '../../[contentId]/email'

/** The page's tabs, in live order. */
export const EDITOR_TABS = [
  { label: 'Content', key: 'content' },
  { label: 'Footer', key: 'footer' },
  { label: 'Preview', key: 'preview' },
  { label: 'Advanced', key: 'advanced' },
  { label: 'Custom Row Categories', key: 'custom-rows' },
]

/** The side panel's tabs (live: an icon over each label). */
export const PANEL_TABS = [
  { label: 'Content', key: 'content' },
  { label: 'Rows', key: 'rows' },
  { label: 'Settings', key: 'settings' },
]

/** The Content tab's tiles, three to a row, in live order. */
export const PALETTE = [
  { label: 'Title', icon: 'heading' },
  { label: 'Paragraph', icon: 'pilcrow' },
  { label: 'List', icon: 'list' },
  { label: 'Image', icon: 'image' },
  { label: 'Button', icon: 'rectangle-horizontal' },
  { label: 'Divider', icon: 'separator-horizontal' },
  { label: 'Spacer', icon: 'move-vertical' },
  { label: 'Social', icon: 'circle-plus' },
  { label: 'HTML', icon: 'file-code' },
  { label: 'Video', icon: 'film' },
  { label: 'Icons', icon: 'star' },
  { label: 'Menu', icon: 'menu' },
  { label: 'Text', icon: 'type' },
]

/** The Rows tab's layouts: each column's share of the row. */
export const ROW_LAYOUTS: number[][] = [[1], [1, 3], [1, 2], [1, 1], [2, 1], [3, 1], [1, 1, 1], [1, 1, 1, 1]]

/** One line of a block: plain, bold, the big title, the button, or a two-cell row. */
export type EmailLine =
  | { kind: 'text' | 'strong' | 'title' | 'heading' | 'button' | 'muted'; text: string }
  | { kind: 'item' | 'total'; label: string; value: string }

export interface EmailBlock {
  id: string
  /** The blue header block. */
  hero?: boolean
  lines: EmailLine[]
  /** What the HTML properties panel's code editor holds. */
  code: string
}

export const EMAIL_BLOCKS: EmailBlock[] = [
  {
    id: 'header',
    hero: true,
    lines: [
      { kind: 'text', text: '{% if tag.store_name %}' },
      { kind: 'strong', text: '{{ tag.store_name | escape }}' },
      { kind: 'text', text: '{% endif %}' },
      { kind: 'title', text: EMAIL_TITLE },
      { kind: 'text', text: EMAIL_INTRO },
      { kind: 'text', text: '{% assign checkout_href = tag.checkout_url | escape %} {% if tag.checkout_url != blank %}' },
      { kind: 'button', text: EMAIL_TITLE.toUpperCase() },
      { kind: 'text', text: '{% endif %}' },
    ],
    code: [
      '<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0">',
      '  <tr>',
      '    <td align="center" style="padding:32px 20px;font-family:Arial,Helvetica,sans-serif">',
      '      {% if tag.store_name %}',
      '      <p style="margin:0 0 16px;font-weight:700">{{ tag.store_name | escape }}</p>',
      '      {% endif %}',
      `      <h1 style="margin:0 0 12px;font-size:32px">${EMAIL_TITLE}</h1>`,
      `      <p style="margin:0 0 20px">${EMAIL_INTRO}</p>`,
      '    </td>',
      '  </tr>',
      '</table>',
    ].join('\n'),
  },
  {
    id: 'summary',
    lines: [
      { kind: 'text', text: '{% if tag.order_reference or tag.amount_due %} {% for item in tag.line_items %} {% endfor %} {% endif %}' },
      { kind: 'heading', text: 'ORDER SUMMARY' },
      { kind: 'text', text: '{% if tag.order_reference %}' },
      { kind: 'muted', text: 'Order reference {{ tag.order_reference | escape }}' },
      { kind: 'text', text: '{% endif %}' },
      { kind: 'item', label: '{{ item.title | escape }}', value: 'Qty {{ item.qty | escape }}' },
      { kind: 'total', label: 'Amount due', value: '{{ tag.amount_due | escape }}' },
      { kind: 'text', text: '{% endif %}' },
      { kind: 'muted', text: EMAIL_CLOSING },
    ],
    code: [
      '<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0">',
      '  <tr>',
      '    <td align="center" style="padding:16px 20px;font-family:Arial,Helvetica,sans-serif">',
      '      <h2 style="margin:0 0 12px;font-size:16px">ORDER SUMMARY</h2>',
      '      {% if tag.order_reference %}',
      '      <p style="margin:0">Order reference {{ tag.order_reference | escape }}</p>',
      '      {% endif %}',
      '    </td>',
      '  </tr>',
      '</table>',
    ].join('\n'),
  },
]

/** The footers the Footer tab's select offers (the account's one, as captured). */
export const FOOTERS: string[] = ['Default Footer']

/** The tags the footer must carry, in the order of the Footer tab's note. */
export const FOOTER_ADDRESS_TAG = '{{campaign.address}}'
export const FOOTER_UNSUBSCRIBE_TAGS = ['{{campaign.unsubscribe_link}}', '{{campaign.unsubscribe_url}}', '{{campaign.one_click_unsub_url}}'] as const

/** The query parameters Google Analytics needs, as the Advanced tab's note lists them. */
export const UTM_PARAMETERS = ['utm_source: maropost', 'utm_medium: {{campaign.type}}', 'utm_campaign: {{campaign.name}}'] as const
