import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import MpFilterButton from './MpFilterButton.vue'
import MpDrawerWrapper from './MpDrawerWrapper.vue'
import { overlayDocs } from '@/stories/decorators'
import { grid, liquidskyDocs } from '@/stories/storyTemplate'

const meta = {
  title: 'Atoms/MpFilterButton',
  component: MpFilterButton,
  tags: ['autodocs', 'liquidsky'],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('atoms-mpfilterbutton') + `
### Overview
The Filter button: an outlined button at the control height, with a count of the filters that are
applied. It opens nothing itself. The page decides what a click does, which is almost always to
open a filter drawer.

**Use when:** filters open from a button that is not in a table toolbar (a page header, an inbox).

**Don't use when:** the filters belong to a table. \`MpDataTableToolbar\` already has this button,
with the drawer and the chips of what is applied; give it \`#filter-content\`.

### Usage
\`\`\`html
<MpFilterButton :count="applied.length" @click="filtersOpen = true" />
<MpDrawerWrapper v-model="filtersOpen" title="Filters">…</MpDrawerWrapper>
\`\`\`

### 🟢 Do's
- **Do** pass \`count\` as the number of filters applied, so the badge and the spoken name agree.
- **Do** add \`append-icon="chevron-down"\` when the button opens a menu, not a drawer.

### 🔴 Don'ts
- **Don't** badge filters the button's own drawer does not hold.
- **Don't** change its height or variant: every control in a toolbar row is the same 40px.

### A11y
- **Provides:** a real button; with a count, the name becomes "Filter (2 applied)" so the badge is
  not the only carrier. Attributes fall through to the button, so an \`aria-label\` you pass wins.
- **Consumer must:** name what opens (the drawer's title), and return focus to the button on close
  (\`MpDrawerWrapper\` does).
- **Gaps:** none found at baseline.
        `,
      },
    },
  },
  argTypes: {
    count: { control: { type: 'number', min: 0 }, description: 'How many filters are applied. 0 shows no badge.' },
    label: { control: 'text', description: 'The button text.' },
    icon: { control: 'text', description: 'Leading Lucide icon; `false` for none.' },
    appendIcon: { control: 'text', description: 'Trailing Lucide icon: `chevron-down` when the button opens a menu.' },
  },
} satisfies Meta<typeof MpFilterButton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { count: 0 },
}

/** The button a drawer opens from, and the pill a menu opens from (`append-icon`, the filter's own name as the label). */
export const Variants: Story = {
  render: grid({ MpFilterButton }, [
    { label: 'opens a drawer', args: {} },
    { label: 'opens a drawer, 2 applied', args: { count: 2 } },
    { label: 'opens a menu (a promoted filter)', args: { label: 'Status', icon: 'circle-dot', appendIcon: 'chevron-down' } },
    { label: 'opens a menu, no icon, 3 chosen', args: { label: 'Channel', icon: false, appendIcon: 'chevron-down', count: 3 } },
  ]),
  args: {} as never,
}

/** Nothing applied, some applied, many applied, and disabled. Hover or tab to a button for its hover and focus states. */
export const States: Story = {
  render: grid({ MpFilterButton }, [
    { label: 'nothing applied', args: {} },
    { label: '1 applied', args: { count: 1 } },
    { label: '12 applied', args: { count: 12 } },
    { label: 'disabled', args: { disabled: true } },
  ]),
  args: {} as never,
}

/** LiquidSky's "With Filters": the button with the drawer it opens. Apply puts a count on the button. */
export const WithFilters: Story = {
  parameters: overlayDocs('640px'),
  render: () => ({
    components: { MpFilterButton, MpDrawerWrapper },
    setup() {
      const open = ref(false)
      const status = ref<string | null>('Active')
      const channel = ref<string[]>(['Email'])
      const applied = ref(2)
      function apply() {
        applied.value = (status.value ? 1 : 0) + (channel.value.length ? 1 : 0)
        open.value = false
      }
      function clear() {
        status.value = null
        channel.value = []
      }
      return { open, status, channel, applied, apply, clear }
    },
    template: `
      <div>
        <MpFilterButton :count="applied" @click="open = true" />
        <MpDrawerWrapper v-model="open" title="Filters" subtitle="Narrow the list">
          <v-select v-model="status" label="Status" :items="['Active', 'Paused', 'Draft']" clearable />
          <v-select v-model="channel" label="Channel" :items="['Email', 'SMS', 'Push']" multiple chips closable-chips />
          <template #footerStart>
            <v-btn variant="text" @click="clear">Clear all</v-btn>
          </template>
          <template #footer>
            <v-btn variant="text" @click="open = false">Cancel</v-btn>
            <v-btn color="primary" variant="flat" @click="apply">Apply filters</v-btn>
          </template>
        </MpDrawerWrapper>
      </div>
    `,
  }),
  args: {} as never,
}
