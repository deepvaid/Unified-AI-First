import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import type { PartnerStep } from '@/partners/steps'
import PartnerSteps from './PartnerSteps.vue'

const steps: PartnerStep[] = [
  { title: 'Sent for review', detail: 'The review agent checks the listing, links, price and store data.', when: 'Dec 22, 2026', state: 'done' },
  { title: 'Tested by a person', detail: 'Someone at Maropost tries it in a sandbox store.', when: 'Dec 24, 2026', state: 'current' },
  { title: 'Approved', detail: 'You get the live key.', state: 'todo' },
  { title: 'Live in the app store', state: 'todo' },
]

const meta = {
  title: 'Product/Partners/PartnerSteps',
  component: PartnerSteps,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  args: { steps },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
Where something stands on its way, from top to bottom: an app through its review, a referral on its way to
becoming a customer, a request that needs a second person. A step is \`done\`, \`current\`, \`todo\`, or \`stopped\` where someone has to act.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerSteps>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Maropost asked for changes: the step it stopped at says what to do. */
export const Stopped: Story = {
  args: { steps: [steps[0]!, { title: 'Changes requested', detail: 'Make the changes, then send the app back.', when: 'Dec 30, 2026', state: 'stopped' }, steps[2]!, steps[3]!] },
}
