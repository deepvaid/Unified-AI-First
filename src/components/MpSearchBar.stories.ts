import { computed, ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import MpSearchBar, { type SearchBarItem } from './MpSearchBar.vue'
import { overlayDocs } from '@/stories/decorators'
import { liquidskyDocs } from '@/stories/storyTemplate'

const PAGES = [
  { group: 'Commerce', icon: 'shopping-cart', title: 'Sales orders', subtitle: 'Find orders, payments, and fulfillment status' },
  { group: 'Commerce', icon: 'package', title: 'Products', subtitle: 'Catalogue, stock and prices' },
  { group: 'Marketing', icon: 'mail', title: 'Email campaigns', subtitle: 'Search campaigns, tags, folders, and sends' },
  { group: 'Contacts', icon: 'users', title: 'Contacts', subtitle: 'Profiles, lists, segments, and fields' },
  { group: 'Admin', icon: 'settings', title: 'Settings', subtitle: 'Company, billing, users, and permissions' },
]

/** A search bar with the filtering an app would do: an "ask" row first, then pages that match. */
function bar(options: { tabs?: boolean; query?: string; openOnLoad?: boolean } = {}) {
  return () => ({
    components: { MpSearchBar },
    setup() {
      const query = ref(options.query ?? '')
      const open = ref(false)
      const tab = ref('All')
      const tabs = options.tabs ? ['All', ...new Set(PAGES.map((page) => page.group))] : []
      const items = computed<SearchBarItem[]>(() => {
        const q = query.value.trim().toLowerCase()
        const pages = PAGES
          .filter((page) => tab.value === 'All' || page.group === tab.value)
          .filter((page) => !q || page.title.toLowerCase().includes(q) || page.subtitle.toLowerCase().includes(q))
        return [
          { id: 'ask', kind: 'ask', sectionLabel: '', icon: 'sparkles', title: q ? `Ask about “${query.value.trim()}”` : 'Ask anything', subtitle: 'Get an answer across this workspace' },
          ...pages.map((page): SearchBarItem => ({ id: page.title, kind: 'nav', sectionLabel: q ? 'Results' : 'Suggested', icon: page.icon, title: page.title, subtitle: page.subtitle })),
        ]
      })
      const chosen = ref('')
      return { query, open, tab, tabs, items, chosen }
    },
    template: `
      <div>
        <div class="d-flex" style="max-width: var(--mp-component-dialog-width-md);">
          <MpSearchBar
            v-model="query"
            v-model:open="open"
            v-model:tab="tab"
            :items="items"
            :tabs="tabs"
            placeholder="Find or Ask"
            ariaLabel="Search this workspace"
            shortcut="K"
            @select="(item) => { chosen = item.title; open = false }"
          >
            <template #brand><v-icon size="13" color="secondary">sparkles</v-icon> Da Vinci</template>
          </MpSearchBar>
        </div>
        <p v-if="chosen" class="text-body-2 text-medium-emphasis mt-4">Chosen: {{ chosen }}</p>
      </div>
    `,
  })
}

async function focusField(canvasElement: HTMLElement) {
  await new Promise(resolve => setTimeout(resolve, 400))
  const input = canvasElement.querySelector<HTMLElement>('.appbar-search input')
  input?.focus()
  input?.click()
}

const meta = {
  title: 'Molecules/MpSearchBar',
  component: MpSearchBar,
  tags: ['autodocs', 'liquidsky'],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('molecules-mpsearchbar') + `
### Overview
The search field of the app bar and the panel it opens. The field is a pill with a search icon, a
placeholder and the keyboard shortcut. A click, typing or Down opens a panel of rows under optional type tabs:
an "ask" row first, then results or suggestions under small headings, each with an icon, a title
and a second line. It is the \`#start\` part of \`MpHeader\`.

The component shows what it is given. The app decides what the rows are, filters them as the
query changes, and acts on \`select\`.

**Use when:** building the app bar's search.

**Don't use when:** searching a table (use \`MpDataTableToolbar\`'s search) or a field in a form
(use a \`v-text-field\` with \`prepend-inner-icon="search"\`).

### Usage
\`\`\`html
<MpSearchBar
  v-model="query"
  v-model:open="open"
  v-model:tab="tab"
  :items="results"
  :tabs="['All', 'Commerce', 'Marketing']"
  placeholder="Find or Ask"
  ariaLabel="Search this workspace"
  shortcut="K"
  @select="go"
/>
\`\`\`

### 🟢 Do's
- **Do** lead with one \`ask\` row, so there is always something to choose.
- **Do** give every row a second line that says what it is or where it goes.

### 🔴 Don'ts
- **Don't** put more than one search bar in a bar.
- **Don't** repeat the placeholder as a label: the field is named by \`ariaLabel\`.

### A11y
- **Provides:** the input is a \`combobox\` that controls a \`listbox\` of \`option\`s, with
  \`aria-expanded\` and \`aria-activedescendant\` for the highlighted row. Focus stays in the input:
  Down and Up move the highlight (Down and typing also open the panel; focus alone does not), Enter chooses the highlighted row,
  Escape closes the panel. Tab moves into the panel, to the type tabs, which are real buttons with
  \`aria-pressed\`. A click on the field opens the panel and never closes it.
- **Consumer must:** pass \`ariaLabel\`, and move focus to what was chosen after \`select\`.
- **Gaps:** none found at baseline.
        `,
      },
    },
  },
  argTypes: {
    items: { control: false, description: 'The rows of the panel, already filtered: `{ id, kind, sectionLabel, icon, title, subtitle? }`.' },
    tabs: { control: false, description: 'Type tabs above the list. Fewer than two shows none.' },
    placeholder: { control: 'text' },
    ariaLabel: { control: 'text', description: 'Names the field: it has no visible label.' },
    shortcut: { control: 'text', description: 'The letter that, with ⌘ on a Mac and Ctrl elsewhere, goes to the field. The field shows it. Empty for none.' },
    select: { control: false, description: 'Event — the row that was chosen.', table: { category: 'events' } },
    brand: { control: false, description: 'Slot — a mark at the end of the panel footer.', table: { category: 'slots' } },
  },
} satisfies Meta<typeof MpSearchBar>

export default meta
type Story = StoryObj<typeof meta>

/** The field at rest. Click it to open the panel. */
export const Default: Story = {
  render: bar(),
}

/** The panel open with nothing typed: the "ask" row, then suggestions. */
export const Open: Story = {
  render: bar(),
  parameters: overlayDocs('520px'),
  play: async ({ canvasElement }) => focusField(canvasElement),
}

/** Type tabs above the list narrow it to one kind of result without retyping. */
export const TypeTabs: Story = {
  render: bar({ tabs: true }),
  parameters: overlayDocs('560px'),
  play: async ({ canvasElement }) => focusField(canvasElement),
}

/** A query with matches: the "ask" row quotes it, and the first result is highlighted so Enter goes there. */
export const WithResults: Story = {
  render: bar({ query: 'set' }),
  parameters: overlayDocs('360px'),
  play: async ({ canvasElement }) => focusField(canvasElement),
}

/** A query with no match: only the "ask" row is left, so there is still something to choose. */
export const NoResults: Story = {
  render: bar({ query: 'zzz' }),
  parameters: overlayDocs('300px'),
  play: async ({ canvasElement }) => focusField(canvasElement),
}

/** A small field with a narrower panel, and words of its own for when nothing fits: the partner portal's. */
export const SmallField: Story = {
  render: () => ({
    components: { MpSearchBar },
    setup() {
      const query = ref('zzz')
      const open = ref(false)
      const items = computed<SearchBarItem[]>(() => PAGES
        .filter((page) => page.title.toLowerCase().includes(query.value.trim().toLowerCase()))
        .map((page) => ({ id: page.title, kind: 'nav', sectionLabel: 'Pages', icon: page.icon, title: page.title, subtitle: page.subtitle })))
      return { query, open, items }
    },
    template: `
      <div class="d-flex" style="max-width: var(--mp-layout-sectionRailWidth);">
        <MpSearchBar v-model="query" v-model:open="open" :items="items" placeholder="Search" ariaLabel="Search this portal" :panel-width="440">
          <template #empty>Nothing here is called “{{ query }}”.</template>
        </MpSearchBar>
      </div>
    `,
  }),
  parameters: overlayDocs('240px'),
  play: async ({ canvasElement }) => focusField(canvasElement),
}
