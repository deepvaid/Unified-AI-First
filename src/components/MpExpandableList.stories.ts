import type { Meta, StoryObj } from '@storybook/vue3'
import MpExpandableList from './MpExpandableList.vue'
import { overlayDocs } from '@/stories/decorators'
import { liquidskyDocs, stack } from '@/stories/storyTemplate'

const COLLECTIONS = ['Premium Full Face', 'Helmets', 'Road', 'Touring', 'Track Day', 'New Arrivals', 'Best Sellers', 'Gift Ideas', 'Summer Sale', 'Staff Picks']

const meta = {
  title: 'Molecules/MpExpandableList',
  component: MpExpandableList,
  tags: ['autodocs', 'liquidsky'],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('molecules-mpexpandablelist') + `
### Overview
A list of values in the space of one. The first value shows as a chip, then "+N more" shows the
rest on hover or keyboard focus. It keeps a table row one line tall when a cell can hold many values:
a product's collections, a menu's items, a contact's tags.

**Use when:** a table cell or a narrow row holds a list whose length varies a lot.

**Don't use when:** every value matters at a glance (show them all and let the row grow), or the
values are states (use \`MpStatusChip\`), or people need to act on a value (the rest are text in a
tooltip, not links).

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
- **Provides:** "+N more" is a tab stop, and the rest of the values are its tooltip, shown on focus
  as well as hover, in reading order and separated by commas.
- **Consumer must:** keep the column's header naming what the values are.
- **Gaps:** the tooltip is not reachable on a touch screen without a long press.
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

/** "+9 more" hovered, so the other nine values show. */
export const Open: Story = {
  args: { items: COLLECTIONS },
  parameters: overlayDocs('240px'),
  decorators: [() => ({ template: '<div class="pt-16"><story /></div>' })],
  play: async ({ canvasElement }) => {
    await new Promise(resolve => setTimeout(resolve, 300))
    canvasElement.querySelector('.v-chip--variant-text')?.dispatchEvent(new MouseEvent('mouseenter'))
  },
}
