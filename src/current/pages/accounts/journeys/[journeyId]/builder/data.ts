// The Journey Builder's palette, in live's order (docs/current-app/specs/journey-builder.md).
// `tone` names the tag colour a group is drawn in; live paints sky, green, indigo, pink and red.
export type PaletteTone = 'sky' | 'green' | 'blue' | 'violet' | 'red'

export interface PaletteGroup {
  title: string
  tone: PaletteTone
  items: string[]
}

export const PALETTE: PaletteGroup[] = [
  {
    title: 'Triggers',
    tone: 'sky',
    items: [
      'New Subscription', 'Campaign Opened', 'Link Clicked', 'Product Purchased', 'Total Revenue',
      'Form Event', 'Api Event', 'Segment Event', 'Contact Field Updated', 'Table Field Updated',
      'Subscription Changed', 'Tag Event', 'Web Page Event', 'Abandoned Cart',
    ],
  },
  {
    title: 'Actions',
    tone: 'green',
    items: [
      'Send Email', 'Send Sms', 'HTTP Post', 'Trigger Journey', 'Send to Facebook', 'End Journey',
      'Change Contact Field', 'Change Table Field', 'Change Subscription', 'Change Tags', 'Add to Do Not Mail',
    ],
  },
  { title: 'Filters', tone: 'blue', items: ['Yes/No', 'Case', '% Split', 'A/B Split'] },
  { title: 'Delay', tone: 'violet', items: ['Delay', 'Delay Until?'] },
  { title: 'End', tone: 'red', items: ['End'] },
]
