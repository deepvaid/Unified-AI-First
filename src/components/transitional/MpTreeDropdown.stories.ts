import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import MpTreeDropdown, { type TreeItem } from './MpTreeDropdown.vue'
import { constrain, overlayDocs } from '@/stories/decorators'
import { liquidskyDocs, transitionalDocs } from '@/stories/storyTemplate'

const CATEGORIES: TreeItem[] = [
  {
    id: 'tax', title: 'Tax categories', children: [
      { id: 'tax-standard', title: 'Standard rate' },
      { id: 'tax-reduced', title: 'Reduced rate' },
      { id: 'tax-zero', title: 'Zero rate' },
      { id: 'tax-exempt', title: 'Exempt' },
    ],
  },
  { id: 'shipping', title: 'Shipping', children: [{ id: 'shipping-freight', title: 'Freight' }] },
  {
    id: 'goods', title: 'Goods', children: [
      { id: 'goods-physical', title: 'Physical goods', children: [{ id: 'goods-bulky', title: 'Bulky items' }, { id: 'goods-fragile', title: 'Fragile items' }] },
      { id: 'goods-digital', title: 'Digital goods' },
    ],
  },
  { id: 'services', title: 'Services', children: [{ id: 'services-install', title: 'Installation' }, { id: 'services-repair', title: 'Repair' }] },
  { id: 'gift-cards', title: 'Gift cards' },
]

/** A tree dropdown bound to a value. */
function field(args: Record<string, unknown>, value: string | string[] | null) {
  return () => ({
    components: { MpTreeDropdown },
    setup: () => ({ args, value: ref(value), items: CATEGORIES }),
    template: `<MpTreeDropdown v-model="value" :items="items" label="Category" v-bind="args" />`,
  })
}

/** Opens the menu, then the named branches in turn. The menu is teleported out of the canvas. */
async function openTree(canvasElement: HTMLElement, branches: string[]) {
  await new Promise(resolve => setTimeout(resolve, 400))
  canvasElement.querySelector<HTMLElement>('.v-field')?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  for (const title of branches) {
    await new Promise(resolve => setTimeout(resolve, 300))
    document.querySelector<HTMLElement>(`[aria-label="Open ${title}"]`)?.click()
  }
}

const meta = {
  title: 'Transitional/MpTreeDropdown',
  component: MpTreeDropdown,
  tags: ['autodocs', 'liquidsky', 'transitional'],
  decorators: [constrain('compact')],
  parameters: {
    docs: {
      description: {
        component: transitionalDocs('Future Maropost files things in flat lists with folders (`MpFolderSelect`) and collections, so it has no tree to choose from.')
          + liquidskyDocs('transitional-mptreedropdown') + `
### Overview
A dropdown whose list is a tree. The field, its label, the menu panel and the chips are the same as
every other field (*Patterns › Form Fields*). What is new is the row:

- an **arrow** that opens the row's children; a row with none keeps the arrow's space, so names line up;
- a **checkbox** when several values can be chosen; a branch is checked when all its leaves are,
  and half-checked when some are;
- the **name**, then how many children it has, muted: "Goods (2)";
- each level steps in by \`component.tree.indent\`.

Typing in the field searches every level at once and lists the matches with the branches they are under.

**Use when:** re-skinning a field of the current app that chooses from nested categories.

**Don't use when:** designing for future Maropost: use a select, or \`MpFolderSelect\` for folders.

### Usage
\`\`\`html
<MpTreeDropdown v-model="categories" :items="tree" label="Category" multiple select-all :max-chips="2" />
\`\`\`

### 🟢 Do's
- **Do** set \`maxChips\` where the field has one line of room.
- **Do** use \`showPath\` when the same name appears under two branches.

### 🔴 Don'ts
- **Don't** nest more than three levels: the menu is 320px wide at most.
- **Don't** use it for a flat list with groups. That is a select with subheaders.

### A11y
- **Provides:** the field is a combobox with its label; rows carry \`aria-level\` and, for a branch,
  \`aria-expanded\`; each arrow is a button named "Open Goods" or "Close Goods"; the count is text.
- **Consumer must:** give the field a \`label\`.
- **Gaps:** the left and right arrow keys do not open and close a branch, as a tree would; the
  arrow button does, and is reached by Tab.
        `,
      },
    },
  },
  argTypes: {
    items: { control: false, description: 'The tree: `{ id, title, children? }[]`.' },
    modelValue: { control: false, description: '`v-model`: one id, or with `multiple` the ids of the chosen leaves.' },
    label: { control: 'text' },
    multiple: { control: 'boolean', description: 'Choose several values.' },
    leafOnly: { control: 'boolean', description: 'With one value: only a row with no children can be chosen.' },
    selectAll: { control: 'boolean', description: 'With `multiple`: a first row that chooses or clears every value.' },
    maxChips: { control: { type: 'number', min: 1 }, description: 'With `multiple`: how many chips show before "+N more".' },
    showPath: { control: 'boolean', description: 'Show a chosen value with the branches it is under.' },
    placeholder: { control: 'text' },
  },
} satisfies Meta<typeof MpTreeDropdown>

export default meta
type Story = StoryObj<typeof meta>

/** One value, closed. Open it to see the tree. */
export const Default: Story = {
  render: field({}, 'goods-digital'),
  args: {} as never,
}

/** One value or several. With several, the chosen leaves are chips with their own remove buttons. */
export const Variants: Story = {
  render: () => ({
    components: { MpTreeDropdown },
    setup: () => ({ items: CATEGORIES, one: ref('services-repair'), many: ref(['tax-standard', 'goods-digital']), path: ref('goods-fragile') }),
    template: `
      <div class="d-flex flex-column ga-4">
        <MpTreeDropdown v-model="one" :items="items" label="One value" />
        <MpTreeDropdown v-model="many" :items="items" label="Several values" multiple />
        <MpTreeDropdown v-model="path" :items="items" label="One value, shown with its branches" show-path />
      </div>
    `,
  }),
  args: {} as never,
}

/** Empty with a placeholder, many values cut to two chips and "+N more", and disabled. */
export const States: Story = {
  render: () => ({
    components: { MpTreeDropdown },
    setup: () => ({
      items: CATEGORIES,
      none: ref<string[]>([]),
      many: ref(['tax-standard', 'tax-reduced', 'tax-zero', 'shipping-freight', 'goods-digital']),
      off: ref('gift-cards'),
    }),
    template: `
      <div class="d-flex flex-column ga-4">
        <MpTreeDropdown v-model="none" :items="items" label="Nothing chosen" placeholder="Any category" multiple />
        <MpTreeDropdown v-model="many" :items="items" label="Five chosen, two chips" multiple :max-chips="2" />
        <MpTreeDropdown v-model="off" :items="items" label="Disabled" disabled />
      </div>
    `,
  }),
  args: {} as never,
}

/** The menu open on one value: two branches open, the chosen row tinted. */
export const SingleOpen: Story = {
  name: 'Single (Open)',
  render: field({}, 'goods-digital'),
  parameters: overlayDocs('520px'),
  play: async ({ canvasElement }) => openTree(canvasElement, ['Goods', 'Physical goods']),
  args: {} as never,
}

/** Several values with Select all: Tax categories is checked because all its leaves are, and Goods is half-checked because one is. Five are chosen; two show as chips. */
export const MultipleOpen: Story = {
  name: 'Multiple with Select All (Open)',
  render: field({ multiple: true, selectAll: true, maxChips: 2 }, ['tax-standard', 'tax-reduced', 'tax-zero', 'tax-exempt', 'goods-digital']),
  parameters: overlayDocs('640px'),
  play: async ({ canvasElement }) => openTree(canvasElement, ['Tax categories']),
  args: {} as never,
}

/** `leafOnly`: a branch only opens and closes; a value is always a row with no children. */
export const LeafOnly: Story = {
  render: field({ leafOnly: true }, null),
  parameters: overlayDocs('420px'),
  play: async ({ canvasElement }) => openTree(canvasElement, ['Services']),
  args: {} as never,
}
