import type { Meta, StoryObj } from '@storybook/vue3'
import MpSplitButton, { type SplitButtonItem } from './MpSplitButton.vue'
import { overlayDocs } from '@/stories/decorators'
import { grid, liquidskyDocs } from '@/stories/storyTemplate'

const NEW_ITEMS: SplitButtonItem[] = [
  { key: 'product', title: 'New product', icon: 'package' },
  { key: 'kit', title: 'New kit', subtitle: 'A product built from other products', icon: 'boxes' },
]

const IMPORT_ITEMS: SplitButtonItem[] = [
  { key: 'csv', title: 'Upload file', subtitle: 'CSV up to 150 MB', icon: 'file-text' },
  { key: 'ftp', title: 'Import over FTP', subtitle: 'Needs an SFTP connection', icon: 'server' },
  { key: 'logs', title: 'Import logs', icon: 'history', divider: true },
]

const meta = {
  title: 'Molecules/MpSplitButton',
  component: MpSplitButton,
  tags: ['autodocs', 'liquidsky'],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('molecules-mpsplitbutton') + `
### Overview
A button that opens a short list of actions, for when one button stands for two or three closely
related things: "New product" is a product or a kit, "Import" is a file or FTP. The whole button
opens the list. There is no default action on the label, so the list always says what will happen.

**Use when:** a page action has two to five variants that people choose between every time.

**Don't use when:** there is one action (use \`v-btn\`), or the actions belong to a row (use
\`MpRowActionsMenu\`), or the choice is a setting that stays chosen (use \`MpSegmentedControl\` or a select).

### Usage
\`\`\`html
<MpSplitButton
  label="New product"
  icon="plus"
  emphasis="prominent"
  :items="[
    { key: 'product', title: 'New product', icon: 'package' },
    { key: 'kit', title: 'New kit', subtitle: 'A product built from other products', icon: 'boxes' },
  ]"
  @select="create"
/>
\`\`\`

### 🟢 Do's
- **Do** use \`emphasis="prominent"\` for the page's one primary action and leave the rest outlined.
- **Do** start each item with a verb, and use \`subtitle\` to say how two items differ.
- **Do** set a group apart with \`divider\` on its first item.

### 🔴 Don'ts
- **Don't** put more than five items in the list. A longer list is a page or a dialog.
- **Don't** hide the page's only action in it.

### A11y
- **Provides:** a button with \`aria-haspopup\` and \`aria-expanded\`; a \`role="menu"\` list named by the
  button's label, with \`role="menuitem"\` items; arrow keys move through the list and Escape closes it,
  returning focus to the button; a disabled item is announced as dimmed.
- **Consumer must:** pass \`menuLabel\` when the button's label does not describe the list.
- **Gaps:** none found at baseline.
        `,
      },
    },
  },
  argTypes: {
    label: { control: 'text', description: 'The button text.' },
    icon: { control: 'text', description: 'Leading Lucide icon.' },
    items: { control: 'object', description: 'The actions: `{ key, title, subtitle?, icon?, disabled?, danger?, divider?, to? }`.' },
    emphasis: { control: 'inline-radio', options: ['default', 'prominent'], description: "`prominent` is the page's primary action (solid); `default` is outlined." },
    disabled: { control: 'boolean' },
    menuLabel: { control: 'text', description: 'Names the list for assistive technology. Defaults to the label.' },
    select: { control: false, description: 'Event — the key of the item that was chosen.', table: { category: 'events' } },
    onSelect: { action: 'select', table: { disable: true } },
  },
} satisfies Meta<typeof MpSplitButton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { label: 'New product', icon: 'plus', emphasis: 'prominent', items: NEW_ITEMS },
}

/** Both emphasis levels. LiquidSky's "Default" is `prominent` here and its "Secondary" is `default`. */
export const Variants: Story = {
  render: grid({ MpSplitButton }, [
    { label: 'emphasis="prominent": the primary action', args: { label: 'New product', icon: 'plus', emphasis: 'prominent', items: NEW_ITEMS } },
    { label: 'emphasis="default": a secondary action', args: { label: 'Import', icon: 'upload', items: IMPORT_ITEMS } },
    { label: 'no leading icon', args: { label: 'Actions', items: IMPORT_ITEMS } },
  ]),
  args: {} as never,
}

/** A disabled button, a button with no items (it is disabled: there is nothing to open), and a list with a disabled item. */
export const States: Story = {
  render: grid({ MpSplitButton }, [
    { label: 'disabled', args: { label: 'New product', icon: 'plus', emphasis: 'prominent', items: NEW_ITEMS, disabled: true } },
    { label: 'no items: disabled', args: { label: 'New', icon: 'plus', emphasis: 'prominent', items: [] } },
    {
      label: 'an item disabled (open it)',
      args: { label: 'New', icon: 'plus', items: [{ key: 'ticket', title: 'New ticket', icon: 'ticket' }, { key: 'contact', title: 'New contact', icon: 'user-plus', disabled: true }] },
    },
  ]),
  args: {} as never,
}

/** The list open: items with icons and a second line, and a group set apart by a rule. */
export const MenuOpen: Story = {
  args: { label: 'Import', icon: 'upload', items: IMPORT_ITEMS },
  parameters: overlayDocs('320px'),
  play: async ({ canvasElement }) => {
    await new Promise(resolve => setTimeout(resolve, 300))
    canvasElement.querySelector<HTMLElement>('.mp-split-button')?.click()
  },
}
