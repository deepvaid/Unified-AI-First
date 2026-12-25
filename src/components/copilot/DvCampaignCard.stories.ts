import type { Meta, StoryObj } from '@storybook/vue3'
import DvCampaignCard from './DvCampaignCard.vue'
import { useCampaignsStore } from '@/stores/useCampaigns'
import { constrain } from '@/stories/decorators'

const meta = {
  title: 'Product/Da Vinci/DvCampaignCard',
  component: DvCampaignCard,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  argTypes: {
    draftId: { control: 'number', description: 'Id of the campaign draft this card represents, used to open it in the builder.' },
    remaining: { control: 'object', description: '`string[]` of what the draft still lacks, said in one quiet line. "Send time" is left out: the row above says it is not scheduled.' },
    name: {
      control: 'text',
      description: 'Campaign name'
    },
    subject: {
      control: 'text',
      description: 'Email subject line or campaign headline'
    },
    audience: {
      control: 'text',
      description: 'Target audience or segment name'
    },
    audienceSize: {
      control: 'number',
      description: 'Number of contacts in the target audience'
    },
    sendTime: {
      control: 'text',
      description: 'Scheduled send time or delivery window'
    },
    channel: {
      control: 'text',
      description: 'Starts the line under the name: "Email to VIP Customer Circle".'
    },
    status: {
      control: 'select',
      options: ['Draft', 'Scheduled', 'Sent', 'Paused'],
      description: 'Current campaign status'
    }
  },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
A campaign Da Vinci drafted, as it stands now: its name, who gets it and how many, the email itself once one is
chosen in the builder, the subject and the send time, and one line for what is still to do. A new draft has no
email yet, and the card says so rather than draw one.

## Do's
- Pass \`draftId\`, so the card follows the campaign when it is changed in the builder
- Always include audience size for context

## Don'ts
- Never imply that a draft was sent or scheduled

## Best Practices
- Keep Review editable draft as the primary action
- Show every remaining prerequisite before handoff
        `
      }
    }
  }
} satisfies Meta<typeof DvCampaignCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    name: 'Spring Sale - Email Campaign',
    subject: 'Limited Time: Save 30% on Spring Collection',
    audience: 'Active Customers (Last 90 Days)',
    audienceSize: 5234,
    sendTime: 'Tomorrow at 10:00 AM EST',
    channel: 'Email',
    status: 'Draft',
    remaining: ['Email content', 'Send time'],
  }
}

export const NeedsDomainSetup: Story = {
  args: {
    name: 'Win-back offer',
    subject: 'It’s been a while — here’s what’s new',
    audience: 'Win-Back Segment',
    audienceSize: 8912,
    sendTime: 'Not scheduled',
    channel: 'Email',
    status: 'Draft',
    remaining: ['Sending domain', 'Email content', 'Send time'],
  }
}

/** A campaign of the account with an email chosen: the email leads the card. */
export const WithItsEmail: Story = {
  render: () => ({
    components: { DvCampaignCard },
    setup: () => ({ campaign: useCampaignsStore().campaigns.find((entry) => entry.status === 'Sent') }),
    template: `<DvCampaignCard v-if="campaign" :draft-id="campaign.id" :name="campaign.name" subject="" :audience="campaign.listName" :audience-size="312" send-time="" channel="Email" />`,
  }),
}
