import type { Meta, StoryObj } from '@storybook/vue3'
import MpListRow from './MpListRow.vue'
import MpWidgetCard from './MpWidgetCard.vue'
import ModuleLandingPage, { type ChildPage } from './ModuleLandingPage.vue'

const BASE = '/accounts/2000290'
const PAGES: ChildPage[] = [
  { icon: 'mail', title: 'Email campaigns', fact: '42 campaigns, 6 drafts', to: `${BASE}/campaigns` },
  { icon: 'route', title: 'Journeys', fact: '6 running of 8', to: `${BASE}/journeys` },
  { icon: 'clipboard-list', title: 'Forms', fact: '8 live of 12', to: `${BASE}/acquisition/forms` },
  { icon: 'layout-panel-top', title: 'Landing pages', fact: '20 pages', to: `${BASE}/landing_pages` },
  { icon: 'bar-chart-3', title: 'Campaign reports', fact: '31 with results', to: `${BASE}/reports` },
]

const meta = {
  title: 'Patterns/Module Landing Page',
  component: ModuleLandingPage,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
A module's front door (Marketing, Content). What is happening in the module comes first, in the
default slot: results, what is due, work to pick up. One compact list of the module's pages closes
it, each with a fact from the account.

**Use when:** a module has several pages and something of its own to show.

**Don't use when:** the module's main page is a list; open the list.

### 🟢 Do's
- **Do** write \`fact\` from the account's own data ("42 campaigns, 6 drafts").
- **Do** put two cards side by side in a \`.mp-landing-row\`, the first the wider.

### 🔴 Don'ts
- **Don't** describe a page in \`fact\`. Its name already says what it is.
- **Don't** add tiles that repeat the side menu.

### A11y
- **Provides:** the title as the page \`h1\`, the pages as a named \`nav\` of links.
        `,
      },
    },
  },
  args: { title: 'Marketing', description: 'What went out, how it did, and what goes out next.', childPages: PAGES, pagesTitle: 'Everything in Marketing' },
  render: (args) => ({
    components: { ModuleLandingPage, MpWidgetCard, MpListRow },
    setup: () => ({ args }),
    template: `
      <ModuleLandingPage v-bind="args">
        <template #actions><v-btn color="primary" variant="flat" prepend-icon="send">New campaign</v-btn></template>
        <div class="mp-landing-row">
          <MpWidgetCard title="Latest sends">
            <MpListRow variant="divided" title="Last Order Dates for Holiday Delivery" subtitle="45,231 sent" meta="45.4% opened" />
            <MpListRow variant="divided" title="December Holiday Gift Guide" subtitle="45,231 sent" meta="42.4% opened" />
          </MpWidgetCard>
          <MpWidgetCard title="Going out next">
            <MpListRow title="VIP Exclusive: Secret Sale Event" subtitle="312 contacts" />
          </MpWidgetCard>
        </div>
      </ModuleLandingPage>
    `,
  }),
} satisfies Meta<typeof ModuleLandingPage>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A module with nothing to show yet is its pages alone. */
export const PagesOnly: Story = {
  render: (args) => ({
    components: { ModuleLandingPage },
    setup: () => ({ args }),
    template: '<ModuleLandingPage v-bind="args" />',
  }),
}
