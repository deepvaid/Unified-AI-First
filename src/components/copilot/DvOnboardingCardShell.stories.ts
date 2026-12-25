import type { Meta, StoryObj } from '@storybook/vue3'
import DvOnboardingCardShell from './DvOnboardingCardShell.vue'
import MpListRow from '@/components/MpListRow.vue'
import { constrain } from '@/stories/decorators'

const meta = {
  title: 'Product/Da Vinci/DvOnboardingCardShell',
  component: DvOnboardingCardShell,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  parameters: {
    docs: {
      description: {
        component: `
\`DvOnboardingCardShell\` is what the two guided cards of Da Vinci share (\`DvCampaignOnboardingCard\` and
\`DvSetupOnboardingCard\`): the answer card, where this is in a guided path, and the main and second button. The
rows differ, so they arrive through the default slot.

- \`totalSteps\` of 1 (the default) shows no step: the goal of guided setup, a campaign that is not the first.
- The rows are \`MpListRow\`s; the card owns the space around them.
- Say a row's state with an icon **and** words, never colour alone.
        `,
      },
    },
  },
  argTypes: {
    title: { control: 'text', description: 'Card title.' },
    description: { control: 'text', description: 'One muted line under the title.' },
    step: { control: 'number', description: 'Where this is in the path, from 1.' },
    totalSteps: { control: 'number', description: 'How many steps the path has. 1 shows none.' },
    primaryAction: { control: 'object', description: 'CampaignOnboardingAction: { label, action }. The main button.' },
    secondaryAction: { control: 'object', description: 'CampaignOnboardingAction for the second button.' },
    onAction: { action: 'action', description: 'Emitted with the action string when either action button is pressed.' },
  },
  args: {
    title: 'Your setup path',
    description: 'Three things left before your first send.',
    step: 2,
    totalSteps: 5,
    primaryAction: { label: 'Start first task', action: 'start-current-task', icon: 'arrow-right' },
    secondaryAction: { label: 'Change goal', action: 'change-goal', icon: 'refresh-cw' },
  },
} satisfies Meta<typeof DvOnboardingCardShell>

export default meta
type Story = StoryObj<typeof meta>

const ROWS = `
  <MpListRow v-for="row in ['Authenticate your sending domain', 'Turn on link tracking', 'Create your first list']" :key="row" density="compact" meta="5 min">
    <template #lead><v-icon size="16">circle</v-icon></template>
    {{ row }}
  </MpListRow>
`

const render: Story['render'] = (args) => ({
  components: { DvOnboardingCardShell, MpListRow },
  setup: () => ({ args }),
  template: `<DvOnboardingCardShell v-bind="args">${ROWS}</DvOnboardingCardShell>`,
})

/** The shell with representative slotted item rows. */
export const Default: Story = { render }

/** One step is no path: nothing is counted. */
export const NoSteps: Story = {
  args: { step: 1, totalSteps: 1, title: 'What would you like to do first?' },
  render,
}

/** Head and buttons only. */
export const NoItems: Story = {
  args: {
    title: 'Setup complete',
    description: 'Everything is ready for your first send.',
    step: 5,
    primaryAction: { label: 'Go to dashboard', action: 'explore-dashboard', icon: 'layout-dashboard' },
    secondaryAction: { label: 'View all setup tasks', action: 'view-all-tasks', icon: 'list-checks' },
  },
  render: (args) => ({
    components: { DvOnboardingCardShell },
    setup: () => ({ args }),
    template: '<DvOnboardingCardShell v-bind="args" />',
  }),
}

/** No action row when neither action is provided. */
export const NoActions: Story = {
  args: { primaryAction: undefined, secondaryAction: undefined },
  render,
}
