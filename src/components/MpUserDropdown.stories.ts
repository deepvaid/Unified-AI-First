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
The user menu: an avatar at the end of the app bar that opens who is signed in, their own settings,
the account and its switcher, the theme, and Sign Out. It is the \`#end\` part of \`MpHeader\`.

- **The trigger** is the avatar alone: initials on the accent colour, or a person icon for a guest.
- **The panel** opens with the name, the email and the role, then two groups, *Personal* and *Account*.
- **Language** and the **account switcher** open a second panel beside the first, one at a time.
- **Theme** is a light / dark switch in its row. **Sign Out** is last, in the error colour.

It is store-driven, like \`MpNotificationsMenu\`: it reads the active account, the visitor's profile
and the theme itself. One per app frame.

**Use when:** building the app bar.

**Don't use when:** a row needs a menu of actions (use \`MpRowActionsMenu\`).

### Usage
\`\`\`html
<MpHeader>
  <template #end>
    <MpUserDropdown>
      <template #extra="{ close }">
        <!-- rows the app adds before Sign Out -->
      </template>
    </MpUserDropdown>
  </template>
</MpHeader>
\`\`\`

### 🟢 Do's
- **Do** keep it the last part of the bar.
- **Do** use \`#extra\` for rows that are the app's own (this app puts its demo controls there), and call \`close\` when one navigates.

### 🔴 Don'ts
- **Don't** add page or product navigation to it. It is about the person and the account.
- **Don't** show the name beside the avatar in the bar: the panel carries the identity.

### A11y
- **Provides:** the trigger is a button named "Open user menu"; rows are buttons, operable with Enter
  and Space; the rows that open a second panel carry \`aria-expanded\`; the chosen account and
  language carry \`aria-pressed\`; languages are marked with their own \`lang\`.
- **Consumer must:** nothing at baseline.
- **Gaps:** the panel is not a \`role="menu"\`, so arrow keys do not move between rows; Tab does.
        `,
      },
    },
  },
  argTypes: {
    accounts: { control: false, description: 'The accounts the switcher lists. Defaults to every account.' },
    extra: { control: false, description: 'Slot — rows the app adds before Sign Out. Receives `{ close }`.', table: { category: 'slots' } },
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

/** The panel open: who is signed in, Personal, Account, Theme and Sign Out. */
export const Open: Story = {
  render: menu('Ross Paquette'),
  parameters: overlayDocs('760px'),
  play: async ({ canvasElement }) => open(canvasElement),
}

/** The account switcher open beside the panel: every account, a search, and Start free trial. */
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
