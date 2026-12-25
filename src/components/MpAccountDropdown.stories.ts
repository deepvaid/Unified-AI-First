import type { Meta, StoryObj } from '@storybook/vue3'
import MpAccountDropdown from './MpAccountDropdown.vue'
import { isolateStorage, overlayDocs } from '@/stories/decorators'
import { useAccountsStore } from '@/stores/useAccounts'

/** The button at the end of a row, as in the bar, in the given account. */
function button(accountId: string) {
  return () => ({
    components: { MpAccountDropdown },
    setup() {
      useAccountsStore().switchTo(accountId)
      return {}
    },
    template: '<div class="d-flex justify-end"><MpAccountDropdown /></div>',
  })
}

const meta = {
  title: 'Molecules/MpAccountDropdown',
  component: MpAccountDropdown,
  tags: ['autodocs'],
  decorators: [isolateStorage],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
The account button of the app bar: the name and number of the account you are in. It opens the accounts you
can switch to, with a search by name or number and your role in each. Switching keeps the page you are on.

It is store-driven (\`useAccounts\`), and shares its list with Switch in \`MpUserDropdown\`.

**Use when:** the app bar has room for it: on a computer.

**Don't use when:** the window is an iPad's or narrower (1180px). There the account card at the top of
\`MpUserDropdown\` is where you switch, so hide this one.

### Usage
\`\`\`html
<MpAccountDropdown />
\`\`\`

### 🟢 Do's
- **Do** put it first among the bar's utilities.

### 🔴 Don'ts
- **Don't** use it to pick a store or a sales channel. It changes the whole app's account.

### A11y
- **Provides:** the button's name says the account and its number; the panel is a named \`role="dialog"\`;
  the account you are in carries \`aria-pressed\`.
- **Consumer must:** nothing at baseline.
- **Gaps:** arrow keys do not move between accounts; Tab does.
        `,
      },
    },
  },
  argTypes: {
    accounts: { control: false, description: 'The accounts listed. Defaults to every account.' },
  },
} satisfies Meta<typeof MpAccountDropdown>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: button('2000290'),
}

/** The accounts open: the one you are in is marked. */
export const Open: Story = {
  render: button('2000290'),
  parameters: overlayDocs('560px'),
  play: async ({ canvasElement }) => {
    await new Promise(resolve => setTimeout(resolve, 400))
    canvasElement.querySelector<HTMLElement>('.account-pill')?.click()
  },
}

/** A long account name is cut in the button, and read in full in the panel. */
export const States: Story = {
  render: button('2000294'),
}
