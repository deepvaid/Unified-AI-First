import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PartnerLeaveQuestion from './PartnerLeaveQuestion.vue'

const meta = {
  title: 'Product/Partners/PartnerLeaveQuestion',
  component: PartnerLeaveQuestion,
  tags: ['autodocs'],
  args: { typed: true },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
Asks before something typed is lost to another address: a link, the menu, Back or a reload. It draws nothing until then.
Put it beside a form (a dialog, or a page that is one) and say when something is \`typed\`. \`PartnerFormDrawer\`,
\`PartnerSayDialog\` and \`PartnerReviewDialog\` have it already. What closes the form itself is the form's own to ask about.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerLeaveQuestion>

export default meta
type Story = StoryObj<typeof meta>

/** Beside a form. In the app, leaving the page while the field is filled asks first. */
export const Default: Story = {
  render: () => ({
    components: { PartnerLeaveQuestion },
    setup() {
      return { words: ref('The prices are gone from our website') }
    },
    template: `
      <div class="d-flex flex-column gap-4">
        <v-text-field v-model="words" label="What did you change? *" placeholder="Both merchants have the login" />
        <PartnerLeaveQuestion :typed="!!words" />
      </div>`,
  }),
}
