import type { Meta, StoryObj } from '@storybook/vue3'
import { ALL_PARTNERS, seedRecord } from '@/partners/seeds'
import PartnerPageHead from './PartnerPageHead.vue'
import PartnerRating from './PartnerRating.vue'
import PartnerTierChip from './PartnerTierChip.vue'

const app = seedRecord('quillmark', new Date()).apps[0]!
const agency = ALL_PARTNERS.find((company) => company.id === 'larkfield')!

const meta = {
  title: 'Product/Partners/PartnerPageHead',
  component: PartnerPageHead,
  tags: ['autodocs'],
  args: { look: app.look, name: app.name, line: app.summary },
  render: (args) => ({
    components: { PartnerPageHead, PartnerRating },
    setup: () => ({ args }),
    template: `
      <PartnerPageHead v-bind="args">
        <template #facts><PartnerRating :average="4.4" :count="7" /><span>Shipping and delivery</span><span>159 stores use it</span></template>
        <template #actions><v-btn color="primary" size="large">Install</v-btn><span class="text-caption text-medium-emphasis">From $19 a month</span></template>
      </PartnerPageHead>
    `,
  }),
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The head of an app's page and of an agency's: its logo, name, one line, the facts a merchant compares, and the one thing to
do about it. \`#facts\` takes a \`<span>\` for each fact; \`#title-append\` stands beside the name.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerPageHead>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** An agency: its tier beside its name. */
export const Agency: Story = {
  args: { look: agency.look, name: agency.name, line: 'Large moves and redesigns for stores that cannot afford a bad week' },
  render: (args) => ({
    components: { PartnerPageHead, PartnerRating, PartnerTierChip },
    setup: () => ({ args }),
    template: `
      <PartnerPageHead v-bind="args">
        <template #title-append><PartnerTierChip tier="Platinum" /></template>
        <template #facts><PartnerRating :average="4.8" :count="4" /><strong>Projects from $15,000</strong><span>Canada, United States</span></template>
        <template #actions><v-btn color="primary" size="large" prepend-icon="mail">Email the agency</v-btn></template>
      </PartnerPageHead>
    `,
  }),
}

/** Without a logo of its own: its colour and its initials. */
export const NoLogoYet: Story = { args: { look: { hue: 'blue', initials: 'LD' }, name: agency.name } }
