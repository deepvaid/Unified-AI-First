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
Everything an app's listing says: pictures, what it does, its plans, the store data it uses and where to get help. The
app store shows it to merchants, and Maropost's reviewer reads the same. The default slot follows the description (its
reviews). \`side\` is the way to get the app: at the end of the narrow column, where it stays in view while the reviews are
read. With \`installed\` it comes first and says where to get help, so the Help card is left out. In one column the plans
and \`side\` are above the reviews.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerAppListing>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** On a store that has the app: what `side` says comes first. */
export const Installed: Story = {
  args: { installed: true },
  render: (args) => ({
    components: { PartnerAppListing },
    setup: () => ({ args }),
    template: `
      <PartnerAppListing v-bind="args">
        <template #side><v-card flat border rounded="lg" class="mp-card-inset">To set it up, follow the guide: quillmark.example/slotwise/set-up</v-card></template>
      </PartnerAppListing>
    `,
  }),
}

/** One picture and one plan: no small pictures to choose from. */
export const Small: Story = { args: { app: seedRecord('quillmark', new Date()).apps[4]! } }
