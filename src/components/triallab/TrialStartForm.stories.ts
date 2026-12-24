import type { Meta, StoryObj } from '@storybook/vue3'
import TrialStartForm from './TrialStartForm.vue'

const meta = {
  title: 'Product/Trial Lab/TrialStartForm',
  component: TrialStartForm,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
The free trial's first page at \`/signup\`, as production has it: what the trial includes, and three
fields (work email, country, company). The password comes after the email's link. Problems are said
once the form has been tried, and the page that holds it decides what happens on \`submit\`.
        `,
      },
    },
  },
  args: { existing: false, submitting: false },
} satisfies Meta<typeof TrialStartForm>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The email already has an account: the way in is to sign in, not a second workspace. */
export const ExistingAccount: Story = { args: { existing: true } }
