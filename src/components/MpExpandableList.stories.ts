import type { Meta, StoryObj } from '@storybook/vue3'
import MpExpandableList from './MpExpandableList.vue'
import { overlayDocs } from '@/stories/decorators'
import { liquidskyDocs, stack } from '@/stories/storyTemplate'

const COLLECTIONS = ['Premium Full Face', 'Helmets', 'Road', 'Touring', 'Track Day', 'New Arrivals', 'Best Sellers', 'Gift Ideas', 'Summer Sale', 'Staff Picks']

const MANY = [
  'Helmets',
  ...Array.from({ length: 12 }, (_, index) => `Collection ${index + 2}`),
  'Seasonal clearance for returning customers in Australia and New Zealand',
  ...Array.from({ length: 16 }, (_, index) => `Collection ${index + 15}`),
]

/** Opens the panel the way a pointer does. It is teleported out of the canvas. */
async function openPanel(canvasElement: HTMLElement) {
  await new Promise(resolve => setTimeout(resolve, 300))
  canvasElement.querySelector('.v-chip--variant-text')?.dispatchEvent(new MouseEvent('mouseenter'))
}

const meta = {
  title: 'Molecules/MpExpandableList',
  component: MpExpandableList,
  tags: ['autodocs', 'liquidsky'],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('molecules-mpexpandablelist') + `
### Overview
A list of values in the space of one. The first value shows as a chip, then "+N more" opens the
rest in a panel, one value to a line, on hover, a click or Enter. It keeps a table row one line tall
when a cell can hold many values: a product's collections, a menu's items, a contact's tags.

The panel has one size limit however many values it holds (\`component.expandableList.*\`): it is at
most 320px wide, where a long value wraps, and at most eight and a half rows tall, where it scrolls.
The half row is on purpose: a cut row shows there is more. Three values or three hundred, the panel
never runs off the window.

**Use when:** a table cell or a narrow row holds a list whose length varies a lot.

**Don't use when:** every value matters at a glance (show them all and let the row grow), or the
values are states (use \`MpStatusChip\`), or people need to act on a value (the rest are text in a
panel, not links).

### Usage
\`\`\`html
<template #item.collections="{ item }">
  <MpExpandableList :items="item.collections" empty-text="Not in a collection" />
</template>
\`\`\`

### 🟢 Do's
- **Do** pass \`emptyText\` in a table, so a row with no values says so instead of leaving a blank cell.
- **Do** put the value that matters most first: it is the one people see.

### 🔴 Don'ts
- **Don't** raise \`visible\` past three. The point is one line.
- **Don't** use it for values people must compare across rows; give those their own columns.

### A11y
- **Provides:** "+N more" is a button and a tab stop, named with the values it stands for, so they
  are read without opening anything. The panel opens on hover, a click, a tap, Enter or Space. Tab
  moves into the open panel, where the arrow keys scroll a long list; Escape closes it and returns
  focus to "+N more".
- **Consumer must:** keep the column's header naming what the values are.
- **Gaps:** none found at baseline.
        `,
      },
    },
  },
  argTypes: {
    items: { control: 'object', description: 'The values, most important first.' },
    visible: { control: { type: 'number', min: 1, max: 3 }, description: 'How many values show as chips before "+N more".' },
    emptyText: { control: 'text', description: 'What to say when there are no values. Nothing renders without it.' },
  },
} satisfies Meta<typeof MpExpandableList>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { items: COLLECTIONS.slice(0, 3) },
}

/** There is no `size` prop: the chips are the table size. The real axis is how many values show before "+N more". */
export const Visible: Story = {
  render: stack({ MpExpandableList }, [
    { label: 'visible=1 (default)', args: { items: COLLECTIONS } },
    { label: 'visible=2', args: { items: COLLECTIONS, visible: 2 } },
    { label: 'visible=3', args: { items: COLLECTIONS, visible: 3 } },
  ]),
  args: {} as never,
}

/** Ten values, three, one (no "+N more") and none (a muted sentence, never an empty cell). */
export const States: Story = {
  render: stack({ MpExpandableList }, [
    { label: 'ten values', args: { items: COLLECTIONS } },
    { label: 'three values', args: { items: COLLECTIONS.slice(0, 3) } },
    { label: 'one value', args: { items: COLLECTIONS.slice(0, 1) } },
    { label: 'no values, with emptyText', args: { items: [], emptyText: 'Not in a collection' } },
  ]),
  args: {} as never,
}

/** "+9 more" hovered: the other nine values, one to a line. Eight fit; the ninth is cut, which shows the list scrolls. */
export const Open: Story = {
  args: { items: COLLECTIONS },
  parameters: overlayDocs('420px'),
  play: async ({ canvasElement }) => openPanel(canvasElement),
}

/**
 * Thirty values, some of them long. The panel is the same size as with nine: a long value wraps
 * at the panel's width and the list scrolls inside its height. This is the case the panel is for.
 */
export const ManyValues: Story = {
  args: { items: MANY },
  parameters: overlayDocs('420px'),
  play: async ({ canvasElement }) => openPanel(canvasElement),
}
