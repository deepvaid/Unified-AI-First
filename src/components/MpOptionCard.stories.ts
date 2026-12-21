import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import MpOptionCard from './MpOptionCard.vue'
import { constrain } from '@/stories/decorators'
import { grid, liquidskyDocs } from '@/stories/storyTemplate'

const meta = {
  title: 'Molecules/MpOptionCard',
  component: MpOptionCard,
  tags: ['autodocs', 'liquidsky'],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('molecules-mpoptioncard') + `
### Overview
\`MpOptionCard\` is the card of a chooser gallery, in **two modes** derived from its props (the
MpListRow "resolve your own tag" rule):

- **Selection** — pass \`selected\`: a keyboard-operable toggle (\`role="button"\`,
  \`aria-pressed\`, Enter/Space) with the primary ring + check when selected. Wizard galleries
  that select-then-commit.
- **Navigation** — pass \`to\` (or \`href\`): a real anchor via v-card's own link rendering,
  natively keyboard operable, **no** \`aria-pressed\` (a link is not a toggle). Click-to-go
  choosers: campaign type, segment builder.

The card owns the chrome; the view owns the grid wrapper and extra body content via slots.
Chooser tiles that are page landmarks pass \`heading-level\` so the title is a real h2/h3.

**Use when:** the user picks one option from a visual set of 2–8 alternatives in a wizard or create flow.

**Don't use when:** the choice is binary (use a switch/checkbox), the list is long (use a select or list), or options can't be described in a title + one line. A disabled state is **not supported** — filter unavailable options out instead of rendering them inert.

### Usage
\`\`\`html
<v-col v-for="opt in options" :key="opt.id" cols="12" sm="4">
  <MpOptionCard
    :selected="selectedId === opt.id"
    :title="opt.title"
    :description="opt.description"
    :icon="opt.icon"
    class="h-100"
    @click="selectedId = opt.id"
  />
</v-col>
\`\`\`

### Slots
- **default** — extra body content below the description (chips, meta rows, inset previews).
- **title-append** — inline beside the title (a "New" chip, a count).
- **media** — full-bleed footer area (top border + background), e.g. a flow mini preview.

### 🟢 Do's
- **Do** keep exactly one card selected per group and drive it from view state.
- **Do** wire \`@click\` on the card; the component emits native click through the root.

### 🔴 Don'ts
- **Don't** re-implement the selected ring in views — pass \`selected\` instead.
- **Don't** nest interactive controls inside the card body; the whole card is the click target.
- **Don't** make more than one card of a group \`emphasis="prominent"\`: it marks the one recommended option.

### A11y
- **Provides (selection mode):** the root is a keyboard-operable toggle button — \`role="button"\`, \`tabindex="0"\`, Enter/Space re-dispatch a native click (so fallthrough \`@click\` handlers fire), and a \`:focus-visible\` ring in the primary theme color; \`aria-pressed\` reflects the selection, and the selected state is marked by both a ring **and** a check icon, so it is never color-only. *(Fixed in the Phase 4 a11y pass.)*
- **Provides (navigation mode):** a real anchor — no \`aria-pressed\`, no synthetic key handling; never announce a link as an unpressed toggle (don't pass \`:selected="false"\` to fake a plain card — omit the prop).
- **Consumer must:** manage single-selection in view state and pass \`selected\` back down.
- **Gaps:** none known — keyboard double-press does not synthesize \`dblclick\`, so keep any \`@dblclick\` shortcut redundant with a visible button (as the wizards do).
        `,
      },
    },
  },
  args: {
    title: 'Abandoned cart recovery',
    description: 'Bring shoppers back with a timed three-email nudge sequence.',
    icon: 'shopping-cart',
  },
  argTypes: {
    selected: { control: 'boolean', description: 'Selection mode: whether this option is selected (primary ring + check, aria-pressed). OMIT entirely for navigation/plain cards — a false value still announces a toggle.' },
    to: { control: 'object', description: 'Navigation mode: RouteLocationRaw — the card renders as a router-link anchor and drops role/aria-pressed.' },
    href: { control: 'text', description: 'Navigation mode: plain anchor target.' },
    headingLevel: { control: 'select', options: [2, 3], description: 'Render the title as a real heading — chooser tiles are page landmarks.' },
    emphasis: { control: 'inline-radio', options: ['default', 'prominent'], description: 'Visual weight. `prominent` is a solid accent card for the one recommended option of a group.' },
    'title-append': { control: false, description: 'Slot — inline beside the title (a "New" chip, a count).', table: { category: 'slots' } },
    title: { control: 'text', description: 'Option name, bold, next to the optional icon avatar.' },
    description: { control: 'text', description: 'One-line supporting copy under the title row.' },
    icon: { control: 'text', description: 'Lucide icon name rendered in a tonal primary avatar before the title.' },
    default: { control: false, description: 'Slot — extra body content below the description (chips, meta rows).', table: { category: 'slots' } },
    media: { control: false, description: 'Slot — full-bleed footer area with top border, e.g. a flow mini preview.', table: { category: 'slots' } },
  },
} satisfies Meta<typeof MpOptionCard>

export default meta
type Story = StoryObj<typeof meta>

/** A selection-mode card, not selected. Clear the `selected` control (or set `href`) to see the other modes. */
export const Default: Story = {
  args: {
    selected: false,
    icon: 'file',
    title: 'Start from scratch',
    description: 'A blank canvas — build the layout yourself.',
  },
}

/**
 * The card resolves its own structure from its props. With **`selected`** it is a toggle button
 * (`aria-pressed`, ring + check) for select-then-commit galleries. With **`to` / `href`** it is a
 * real link, with no pressed state. With **neither** it is a plain action button. Inspect the
 * DOM to see the three roots.
 */
export const Variants: Story = {
  render: grid({ MpOptionCard }, [
    {
      label: 'selection mode — pass selected',
      args: { selected: true, icon: 'layout-template', title: 'Use a template', description: 'Start from a proven layout.' },
    },
    {
      label: 'navigation mode — pass to or href',
      args: { href: '#templates', icon: 'layout-grid', title: 'Browse templates', description: 'Opens the template gallery.' },
    },
    {
      label: 'plain action — neither',
      args: { icon: 'file', title: 'Start from scratch', description: 'A blank canvas.' },
    },
  ]),
}

/**
 * `emphasis="prominent"` paints the card solid in the accent, with every word and icon in the accent's
 * own foreground. Use it for the one recommended option of a pair, so the two are not read as equals:
 * never for more than one card in a group.
 */
export const Emphasis: Story = {
  render: grid({ MpOptionCard }, [
    { label: 'default', args: { icon: 'layout-dashboard', title: 'Open Maropost', description: 'Go straight to the dashboard.' } },
    { label: 'prominent', args: { emphasis: 'prominent', icon: 'audio-lines', title: 'Talk to Da Vinci', description: 'Ask how sales are going, out loud or by typing.' } },
    { label: 'prominent, selected', args: { emphasis: 'prominent', selected: true, icon: 'layout-template', title: 'Use a template', description: 'Start from a proven layout.' } },
  ]),
}

/** Selected, unselected, and focus — tab through to see the focus ring. */
export const States: Story = {
  render: grid({ MpOptionCard }, [
    { label: 'unselected', args: { selected: false, icon: 'file', title: 'Start from scratch', description: 'A blank canvas.' } },
    { label: 'selected', args: { selected: true, icon: 'layout-template', title: 'Use a template', description: 'Start from a proven layout.' } },
    { label: 'tab to focus', args: { selected: false, icon: 'sparkles', title: 'Draft with Da Vinci', description: 'Let AI propose a first pass.' } },
  ]),
}

/** The default slot (chips under the description) and the full-bleed `#media` footer. */
export const WithMedia: Story = {
  args: { selected: true },
  render: (args) => ({
    components: { MpOptionCard },
    setup: () => ({ args }),
    template: `
      <MpOptionCard v-bind="args">
        <div class="d-flex gap-2 mt-3">
          <v-chip size="x-small" variant="tonal" color="primary">4 steps</v-chip>
          <v-chip size="x-small" variant="tonal" color="secondary">1 branch</v-chip>
        </div>
        <template #media>
          <div class="pa-4 d-flex justify-center text-medium-emphasis text-caption">
            Flow preview renders here
          </div>
        </template>
      </MpOptionCard>
    `,
  }),
  decorators: [constrain('narrow')],
}

export const SelectionGroup: Story = {
  render: () => ({
    components: { MpOptionCard },
    setup() {
      const selectedId = ref('newsletter')
      const options = [
        { id: 'promo', title: 'Promotional Sale', icon: 'heart-handshake', description: 'Highlight discounts and flash deals' },
        { id: 'newsletter', title: 'Newsletter', icon: 'newspaper', description: 'Curated content updates' },
        { id: 'launch', title: 'Product Launch', icon: 'rocket', description: 'Announce a new product arrival' },
      ]
      return { selectedId, options }
    },
    template: `
      <v-row>
        <v-col v-for="opt in options" :key="opt.id" cols="12" sm="4">
          <MpOptionCard
            :selected="selectedId === opt.id"
            :title="opt.title"
            :description="opt.description"
            :icon="opt.icon"
            class="h-100"
            @click="selectedId = opt.id"
          />
        </v-col>
      </v-row>
    `,
  }),
  decorators: [constrain('wide')],
}

/** Navigation mode: real links (inspect the DOM — anchors, no aria-pressed), with a title-append badge. */
export const NavigationTiles: Story = {
  render: () => ({
    components: { MpOptionCard },
    template: `
      <v-row>
        <v-col cols="12" sm="6">
          <MpOptionCard
            class="h-100"
            title="Next-Gen segment builder"
            description="Build rules from contact attributes, purchases and campaign activity."
            icon="sparkles"
            :heading-level="2"
            href="#next-gen"
          >
            <template #title-append>
              <v-chip size="small" color="primary" variant="tonal" class="ml-auto">New</v-chip>
            </template>
            <p class="text-caption font-weight-medium text-primary mb-0 mt-2">Recommended for new segments</p>
          </MpOptionCard>
        </v-col>
        <v-col cols="12" sm="6">
          <MpOptionCard
            class="h-100"
            title="Legacy segment builder"
            description="The original builder, with multiple sets of rules."
            icon="layers"
            :heading-level="2"
            href="#legacy"
          />
        </v-col>
      </v-row>
    `,
  }),
  decorators: [constrain('section')],
}
