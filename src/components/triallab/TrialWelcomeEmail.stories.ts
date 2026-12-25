import type { Meta, StoryObj } from '@storybook/vue3'
import TrialWelcomeEmail from './TrialWelcomeEmail.vue'
import { constrain } from '@/stories/decorators'

const meta = {
  title: 'Product/Trial Lab/TrialWelcomeEmail',
  component: TrialWelcomeEmail,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
"Check your email" with the email itself on the page: the prototype sends none, so its button does
what the email's would. The address can be corrected and the email sent again.
        `,
      },
    },
  },
  args: { email: 'sam@birchsupply.example', link: '/signup/verify-link/example', expired: false },
} satisfies Meta<typeof TrialWelcomeEmail>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The link is past its time: only a new email helps. */
export const Expired: Story = { args: { expired: true } }
