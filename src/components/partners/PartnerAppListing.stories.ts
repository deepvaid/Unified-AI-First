import type { Meta, StoryObj } from '@storybook/vue3'
import { seedRecord } from '@/partners/seeds'
import PartnerAppListing from './PartnerAppListing.vue'

const meta = {
  title: 'Product/Partners/PartnerAppListing',
  component: PartnerAppListing,
  tags: ['autodocs'],
  args: { app: seedRecord('quillmark', new Date()).apps[0]! },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
Everything an app's listing says: its pictures with what each shows, what it does, the store data it uses, where to get
help, and its plans. The app store shows it to merchants, and Maropost's reviewer reads the same. The default slot is at
the end (its reviews). The plans are in the one card of the page, which stays in view while the reviews are read; \`side\`
is under them, the way to get the app. With \`plan\`, the plan of a store that has the app, \`side\` is above them and says
what to do next. In one column the card stands between what the app does and the rest.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerAppListing>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** On a store that has the app: what `side` says comes first, and its plan is marked. */
export const Installed: Story = {
  args: { plan: 'starter' },
  render: (args) => ({
    components: { PartnerAppListing },
    setup: () => ({ args }),
    template: `
      <PartnerAppListing v-bind="args">
        <template #side><p class="mb-0">To set it up, follow the guide: quillmark.example/slotwise/set-up</p></template>
      </PartnerAppListing>
    `,
  }),
}

/** One picture, without a line under it, and one plan: an app somebody has just added. */
export const Small: Story = { args: { app: { ...seedRecord('quillmark', new Date()).apps[4]!, id: '1999', pictures: ['art:sizes'] } } }
