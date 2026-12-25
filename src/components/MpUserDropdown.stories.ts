import type { Meta, StoryObj } from '@storybook/vue3'
import MpUserDropdown from './MpUserDropdown.vue'
import { isolateStorage, overlayDocs } from '@/stories/decorators'
import { liquidskyDocs } from '@/stories/storyTemplate'
import { useAccountsStore } from '@/stores/useAccounts'
import { useUserProfile } from '@/stores/useUserProfile'

/** The menu at the end of a row, where it sits in the bar, signed in as the given visitor. */
function menu(name: string | null, extra = '') {
  return () => ({
    components: { MpUserDropdown },
    setup() {
      useAccountsStore().switchTo('2000290')
      const profile = useUserProfile()
      if (name) profile.setName(name)
      else profile.clearName()
      return {}
    },
    template: `<div class="d-flex justify-end"><MpUserDropdown>${extra}</MpUserDropdown></div>`,
  })
}

async function open(canvasElement: HTMLElement, then?: string) {
  await new Promise(resolve => setTimeout(resolve, 400))
  canvasElement.querySelector<HTMLElement>('.user-pill')?.click()
  if (!then) return
  await new Promise(resolve => setTimeout(resolve, 300))
  // The menu is teleported out of the canvas.
  document.querySelector<HTMLElement>(then)?.click()
}

const meta = {
  title: 'Molecules/MpUserDropdown',
  component: MpUserDropdown,
  tags: ['autodocs', 'liquidsky'],
  decorators: [isolateStorage],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('molecules-mpuserdropdown') + `
### Overview
The menu under your name, the last part of the app bar and the same in every product and every account
(One account menu proposal, December 2026). From the top:

- **Who you are:** the name and the email, or "Add your name" for a guest.
- **The account you are in:** its name, number and your role in it, and **Switch**, which opens the
  accounts with a search by name or number.
- **This account:** Account & billing, Users & roles, API keys, Integrations, Background jobs, All settings.
- **You:** Profile & security, Preferences, Language, and Look (light, dark or auto).
- **Find any page or setting**, then **Sign out**, last and in the error colour.

It is store-driven, like \`MpNotificationsMenu\`: it reads the active account, the visitor's profile
and the theme itself. One per app frame. Help is in \`MpHelpMenu\`, beside it.

**Use when:** building the app bar.

**Don't use when:** a row needs a menu of actions (use \`MpRowActionsMenu\`).

### Usage
\`\`\`html
<MpHeader>
  <template #end>
    <MpUserDropdown @find="openSearch">
      <template #extra="{ close }">
        <!-- rows the app adds before Sign out -->
      </template>
    </MpUserDropdown>
  </template>
</MpHeader>
\`\`\`

### 🟢 Do's
- **Do** keep it the last part of the bar.
- **Do** open the app's search on \`find\`.
- **Do** use \`#extra\` for rows that are the app's own (this app puts its demo controls there), and call \`close\` when one navigates.

### 🔴 Don'ts
- **Don't** change its rows with the account's products or the person's role. A page someone may not change says who can.
- **Don't** add help links to it: they belong to \`MpHelpMenu\`.
- **Don't** add page or product navigation to it. It is about the person and the account.

### A11y
- **Provides:** the trigger is a button named "Open user menu"; pages are links and the rest are buttons;
  the rows that open a second panel carry \`aria-expanded\`, the focus goes to that panel and comes back
  with it; the chosen account and language carry \`aria-pressed\`; languages are marked with their own \`lang\`.
  On a narrow screen the second panel takes the menu's place, with Back above it.
- **Consumer must:** handle \`find\`.
- **Gaps:** the panel is not a \`role="menu"\`, so arrow keys do not move between rows; Tab does.
        `,
      },
    },
  },
  argTypes: {
    accounts: { control: false, description: 'The accounts the switcher lists. Defaults to every account.' },
    extra: { control: false, description: 'Slot — rows the app adds before Sign out. Receives `{ close }`.', table: { category: 'slots' } },
    onFind: { control: false, description: 'Emit `find` — "Find any page or setting" was chosen: open the app\'s search.', table: { category: 'events' } },
  },
} satisfies Meta<typeof MpUserDropdown>

export default meta
type Story = StoryObj<typeof meta>

/** The trigger at rest: the avatar with the visitor's initials. Hover or tab to it for the ring. */
export const Default: Story = {
  render: menu('Ross Paquette'),
}

/** The two identities of the trigger and the panel's header: a named person (initials) and a guest (a person icon and "Add your name"). */
export const States: Story = {
  render: () => ({
    components: { MpUserDropdown },
    setup() {
      useAccountsStore().switchTo('2000290')
      useUserProfile().clearName()
      return {}
    },
    template: `
      <div class="d-flex align-center ga-4">
        <span class="text-caption text-medium-emphasis">guest: a person icon on the trigger, and "Add your name" in the panel.</span>
        <MpUserDropdown />
      </div>
    `,
  }),
  parameters: overlayDocs('760px'),
  play: async ({ canvasElement }) => open(canvasElement),
}

/** The panel open: who you are, the account you are in, its pages, your own settings, and Sign out. */
export const Open: Story = {
  render: menu('Ross Paquette'),
  parameters: overlayDocs('760px'),
  play: async ({ canvasElement }) => open(canvasElement),
}

/** Switch opens the accounts beside the panel: a search by name or number, your role in each, and Start free trial. */
export const AccountsPanel: Story = {
  render: menu('Ross Paquette'),
  parameters: overlayDocs('760px'),
  play: async ({ canvasElement }) => open(canvasElement, '.um-account-trigger'),
}

/** The Language panel open beside the panel. Languages are listed under their own names. */
export const LanguagePanel: Story = {
  render: menu('Ross Paquette'),
  parameters: overlayDocs('760px'),
  play: async ({ canvasElement }) => open(canvasElement, '.um-language-trigger'),
}
