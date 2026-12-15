import type { Meta, StoryObj } from '@storybook/vue3'
import MpBreadcrumb from './MpBreadcrumb.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import { constrain } from '@/stories/decorators'
import { liquidskyDocs, stack, transitionalDocs } from '@/stories/storyTemplate'

const HOME = { title: 'Home', to: '/accounts/2000290/dashboard' }
const CAMPAIGNS = { title: 'Campaigns', to: '/accounts/2000290/campaigns' }
const SETTINGS = { title: 'Settings', to: '/accounts/2000290/settings' }
const USERS = { title: 'User management', to: '/accounts/2000290/settings/users' }

const meta = {
  title: 'Transitional/MpBreadcrumb',
  component: MpBreadcrumb,
  tags: ['autodocs', 'liquidsky', 'transitional'],
  parameters: {
    docs: {
      description: {
        component: transitionalDocs('Future Maropost shows where a page sits with the plain-text `eyebrow` of `MpPageHeader` and one back link.')
          + liquidskyDocs('transitional-mpbreadcrumb') + `
### Overview
A trail of links from the top of the app down to the current page, for the pages of the current app
that have one. It wears the eyebrow's type (small, uppercase, muted) so the top of a page reads the
same in the current app and in future Maropost. The levels are links; the last one is the current
page and is plain text.

**Use when:** re-skinning a page of the current app that already has a breadcrumb trail.

**Don't use when:** designing a page for future Maropost. Use \`MpPageHeader\` with \`eyebrow\` and, on
a detail page, \`backTo\`.

### Usage
\`\`\`html
<MpBreadcrumb
  :items="[
    { title: 'Home', to: '/' },
    { title: 'Campaigns', to: '/campaigns' },
    { title: 'Spring sale' },
  ]"
/>
<MpPageHeader title="Spring sale" />
\`\`\`

### 🟢 Do's
- **Do** put it directly above the page title, with nothing between them.
- **Do** end the trail with the current page, named as the page title names it.
- **Do** set \`ellipsis\` where the trail has one line of room and level names can be long.

### 🔴 Don'ts
- **Don't** combine it with the \`eyebrow\` or the \`backTo\` link of \`MpPageHeader\`: a page has one way up.
- **Don't** style a single trail differently. There are no class props; the look comes from tokens.

### A11y
- **Provides:** a \`nav\` landmark named "Breadcrumb" around an ordered list; \`aria-current="page"\` on
  the last level; \`aria-disabled\` on a level that cannot be opened; separators hidden from assistive
  technology; a visible focus ring on every link; the full name in \`title\` when a level is cut.
- **Consumer must:** pass a different \`ariaLabel\` if a page has two trails.
- **Gaps:** none found at baseline.
        `,
      },
    },
  },
  argTypes: {
    items: { control: 'object', description: 'The levels, from the top down: `{ title, to?, href?, disabled? }`. The last one is the current page and is never a link.' },
    ellipsis: { control: 'boolean', description: 'Cut a long level with an ellipsis and keep the trail on one line. Off, the current page may wrap.' },
    ariaLabel: { control: 'text', description: 'Name of the `nav` landmark.' },
  },
} satisfies Meta<typeof MpBreadcrumb>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    items: [HOME, CAMPAIGNS, { title: 'Spring sale' }],
  },
}

/** There is no `size` prop. The real axis is how many levels the trail has. */
export const Levels: Story = {
  render: stack({ MpBreadcrumb }, [
    { label: 'one level: the current page only', args: { items: [{ title: 'Dashboard' }] } },
    { label: 'two levels', args: { items: [CAMPAIGNS, { title: 'Spring sale' }] } },
    { label: 'three levels', args: { items: [HOME, CAMPAIGNS, { title: 'Spring sale' }] } },
    { label: 'five levels', args: { items: [HOME, SETTINGS, USERS, { title: 'Roles', to: '/accounts/2000290/settings/roles' }, { title: 'Store manager' }] } },
  ]),
  args: {} as never,
}

/**
 * A link, a level with no address, a level the person may not open, and the current page.
 * Hover a link, or tab to it, to see the hover colour and the focus ring.
 */
export const States: Story = {
  render: stack({ MpBreadcrumb }, [
    { label: 'links, then the current page', args: { items: [HOME, SETTINGS, { title: 'Billing' }] } },
    { label: 'a disabled level: shown, not a link', args: { items: [HOME, { title: 'Restricted area', disabled: true }, { title: 'Audit log' }] } },
    { label: 'a level with no address: plain text', args: { items: [HOME, { title: 'Reports' }, { title: 'Sales summary' }] } },
    { label: 'a level outside the app (href)', args: { items: [{ title: 'Help centre', href: 'https://example.com/help' }, { title: 'Sending domains' }] } },
  ]),
  args: {} as never,
}

/** `ellipsis` keeps the trail on one line: each level is cut at `component.breadcrumb.itemMaxWidth` and keeps its full name in `title`. */
export const Ellipsis: Story = {
  args: {
    ellipsis: true,
    items: [
      HOME,
      { title: 'Administration and account settings', to: '/accounts/2000290/settings' },
      USERS,
      { title: 'Roles and permissions for the store team' },
    ],
  },
  decorators: [constrain('section')],
}

/** Without `ellipsis` the levels above stay whole and the current page wraps to the next line. */
export const WithoutEllipsis: Story = {
  args: {
    items: [
      { title: 'Transactional SMS campaigns', to: '/accounts/2000290/sms' },
      { title: 'A long campaign name that moves to the next row and wraps across the full width of the trail (copy)' },
    ],
  },
  decorators: [constrain('narrow')],
}

/** One level is the current page: plain text, no separator. */
export const Single: Story = {
  args: { items: [{ title: 'Current page' }] },
}

/** No levels: the component renders nothing, not an empty landmark, so the page title starts at the top. */
export const Empty: Story = {
  render: () => ({
    components: { MpBreadcrumb, MpPageHeader },
    template: `
      <div class="d-flex flex-column ga-1">
        <MpBreadcrumb :items="[]" />
        <MpPageHeader title="Dashboard" subtitle="A page at the top of the app has no trail" />
      </div>
    `,
  }),
  args: {} as never,
}

/**
 * The top of a page in the current app: the trail directly above the page title. This is also the
 * reference for LiquidSky's `MpPageTitle`, which is `MpPageHeader` with no `eyebrow` and no `backTo`.
 */
export const PageTop: Story = {
  render: () => ({
    components: { MpBreadcrumb, MpPageHeader },
    setup: () => ({ items: [HOME, CAMPAIGNS, { title: 'Spring sale' }] }),
    template: `
      <div class="d-flex flex-column ga-1">
        <MpBreadcrumb :items="items" />
        <MpPageHeader title="Spring sale" subtitle="Sent 12 Apr 2026 to 18,240 contacts">
          <template #actions>
            <v-btn variant="outlined">Export</v-btn>
            <v-btn color="primary" variant="flat" prepend-icon="plus">New campaign</v-btn>
          </template>
        </MpPageHeader>
      </div>
    `,
  }),
  args: {} as never,
}
