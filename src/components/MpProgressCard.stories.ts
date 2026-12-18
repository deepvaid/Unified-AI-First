import type { Meta, StoryObj } from '@storybook/vue3'
import MpPageHeader from './MpPageHeader.vue'
import { constrain } from '@/stories/decorators'
import { liquidskyDocs, stack } from '@/stories/storyTemplate'
import MpProgressCard from './MpProgressCard.vue'

const meta = {
  title: 'Molecules/MpProgressCard',
  component: MpProgressCard,
  tags: ['autodocs', 'liquidsky'],
  decorators: [constrain('wide')],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('molecules-mpprogresscard') + `
### Overview
A card that says how far along a set of tasks is: a ring with the percentage, a title, a caption
and a bar. It was the onboarding banner; the name says what it is, not where it is used.

- **On a checklist page** (Get started) it opens the page. The title is the count ("6 of 16 tasks complete").
- **On a task page** it sits under the page header while someone does one task. Pass a
  \`title\` naming the task; the count moves to its own line above the bar, and \`actionLabel\` +
  \`to\` add the link back to the full list at the end of the row.

The percentage is worked out from \`done\` and \`total\`. On a phone the link drops under the text.

**Use when:** a page shows progress through a known number of tasks (setup, a launch checklist).

**Don't use when:** the progress is a quota or a limit (use \`MpUsageMeter\`), or a message needs
attention (use \`MpAlert\` or \`MpBanner\`: this card is not feedback).

### Usage
\`\`\`html
<MpProgressCard
  :done="7"
  :total="16"
  title="Onboarding: Set up your sending domain"
  caption="This task is part of Connect with your customers."
  action-label="View all tasks"
  :to="{ name: 'GetStarted', params: { accountId } }"
/>
\`\`\`

### A11y
- **Provides:** the count as text in the title or on its own line, so the ring and the bar are not
  the only carriers; the ring is hidden from assistive technology and the bar is a named progress bar.
- **Consumer must:** keep \`title\` meaningful on its own when it replaces the count.
- **Gaps:** none found at baseline.
        `,
      },
    },
  },
  argTypes: {
    done: { control: { type: 'number', min: 0 }, description: 'Tasks completed.' },
    total: { control: { type: 'number', min: 0 }, description: 'Tasks in the plan.' },
    title: { control: 'text', description: 'Replaces the count as the title. The count then gets its own line above the bar.' },
    caption: { control: 'text', description: 'Muted line under the title.' },
    hideCount: { control: 'boolean', description: 'Drops the count line under a custom title.' },
    actionLabel: { control: 'text', description: 'Link at the end of the row. Needs `to`.' },
    to: { control: 'object', description: 'Route the link opens.' },
  },
  args: {
    done: 6,
    total: 16,
    caption: 'Most merchants finish setup in under an hour.',
  },
} satisfies Meta<typeof MpProgressCard>

export default meta
type Story = StoryObj<typeof meta>

/** The form that opens the Get started page: the count is the title. */
export const Default: Story = {}

/** On one setup task's page, under the page header: the task is the title and the link goes back to the list. */
export const OnTaskPage: Story = {
  args: {
    done: 7,
    title: 'Onboarding: Set up your sending domain',
    caption: 'This task is part of Connect with your customers.',
    actionLabel: 'View all tasks',
    to: { name: 'GetStarted', params: { accountId: '2000290' } },
  },
  render: (args) => ({
    components: { MpPageHeader, MpProgressCard },
    setup: () => ({ args }),
    template: `
      <div>
        <MpPageHeader
          eyebrow="Settings · Sending domains · New domain"
          title="New sending domain"
          subtitle="Verify the domain your campaigns are sent from."
        />
        <MpProgressCard v-bind="args" class="mt-4" />
      </div>
    `,
  }),
}

/** Not started, part way and complete. A complete plan says so in the title and drops the count line. */
export const States: Story = {
  render: stack({ MpProgressCard }, [
    { label: 'Not started', args: { done: 0 } },
    { label: 'Part way', args: { done: 6 } },
    {
      label: 'Complete',
      args: {
        done: 16,
        title: 'Setup complete — nicely done.',
        caption: 'Your store, email, audience, and support desk are ready for customers.',
        hideCount: true,
      },
    },
  ]),
}
