import type { Meta, StoryObj } from '@storybook/vue3'
import DvCampaignOnboardingCard from './DvCampaignOnboardingCard.vue'

const meta = {
  title: 'Product/Da Vinci/DvCampaignOnboardingCard',
  component: DvCampaignOnboardingCard,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
\`DvCampaignOnboardingCard\` is the campaign-readiness chat card Da Vinci renders before a first
draft: the campaign's name, who gets it, and what was checked. A check that is fine is one quiet line. One that
is not (\`needs-setup\` / \`unknown\`) is a row that opens the page where it is put right.

**Use when:** the assistant is walking a merchant through campaign prerequisites (sending
domain, list, content).

**Don't use when:** the flow is generic guided setup rather than campaign readiness — use
\`DvSetupOnboardingCard\`, its structural counterpart.

### 🟢 Do's
- **Do** give every item a \`routeName\` + \`actionLabel\` when it can be fixed, so the card links
  straight to the fix.
- **Do** write an item's \`description\` as the whole line: "Sending domain authenticated".

### 🔴 Don'ts
- **Don't** use \`unknown\` as a default status; it reads as "can't verify" and should be rare.

### A11y
- **Provides:** what is missing is said in words, never by color alone, and its row is a button named for
  what it opens.
- **Consumer must:** handle the emitted \`action\` string — the card is presentational.
        `,
      },
    },
  },
  args: {
    title: 'Flash Sale — Special offer',
    description: '',
    step: 3,
    totalSteps: 1,
    items: [
      {
        id: 'domain',
        label: 'Sending domain',
        description: 'Sending domain authenticated',
        status: 'ready',
        routeName: 'SettingsDnsSetup',
        actionLabel: 'Set up domain',
      },
      {
        id: 'audience',
        label: 'Audience',
        description: 'Choose a list or segment before the campaign can be sent.',
        status: 'needs-setup',
        routeName: 'ContactLists',
        actionLabel: 'Create an audience',
      },
      {
        id: 'content',
        label: 'Email content',
        description: '150 email templates to choose from',
        status: 'ready',
        routeName: 'EmailContent',
        actionLabel: 'Browse templates',
      },
    ],
    primaryAction: {
      label: 'Continue with a draft',
      action: 'continue-draft',
      icon: 'file-pen-line',
    },
    secondaryAction: {
      label: 'Change brief',
      action: 'change-brief',
      icon: 'refresh-cw',
    },
  },
  argTypes: {
    title: { control: 'text', description: 'Card heading \u2014 the thing being set up.' },
    description: { control: 'text', description: 'Supporting line under the title. Defaults to empty.' },
    items: { control: 'object', description: '`CampaignReadinessItem[]` \u2014 each with a `status` of `ready`, `needs-setup` or `unknown`, which decides how it is drawn: a quiet line, or a row that opens the page to fix it.' },
    primaryAction: { control: 'object', description: '`CampaignOnboardingAction` for the main button. Emits `action` with its key when pressed.' },
    secondaryAction: { control: 'object', description: 'Optional second action, rendered at lower emphasis. Emits `action` the same way.' },
    step: {
      control: { type: 'number', min: 1, max: 4 },
      description: 'Current step, 1-based. Shown when the flow has more than one.',
    },
    totalSteps: {
      control: { type: 'number', min: 1, max: 6 },
      description: 'Total steps in the flow. Only a first campaign is walked through as steps; 1 shows none.',
    },
  },
} satisfies Meta<typeof DvCampaignOnboardingCard>

export default meta
type Story = StoryObj<typeof meta>

export const NeedsSetup: Story = {}

export const Ready: Story = {
  args: {
    title: 'Flash Sale — Special offer',
    description: 'VIP Customer Circle · 312 contacts',
    items: [
      {
        id: 'domain',
        label: 'Sending domain',
        description: 'Sending domain authenticated',
        status: 'ready',
        routeName: 'SettingsDnsSetup',
        actionLabel: 'Review domain',
      },
      {
        id: 'content',
        label: 'Email content',
        description: '150 email templates to choose from',
        status: 'ready',
        routeName: 'EmailContent',
        actionLabel: 'Browse templates',
      },
    ],
  },
}

/** A first campaign, walked through as steps, with a check Da Vinci could not make. */
export const CannotVerify: Story = {
  args: {
    description: 'VIP Customer Circle · 312 contacts',
    totalSteps: 4,
    items: [
      {
        id: 'domain',
        label: 'Sending domain',
        description: 'The sending domain has not been checked yet.',
        status: 'unknown',
        routeName: 'SettingsDnsSetup',
        actionLabel: 'Check DNS setup',
      },
    ],
  },
}
