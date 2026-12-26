import type { Meta, StoryObj } from '@storybook/vue3'
import DvIntentCardList from './DvIntentCardList.vue'
import { todayRows } from '@/davinci/today'
import type { DvCardDescriptor } from '@/composables/useDaVinciIntents'

const meta = {
  title: 'Product/Da Vinci/Voice/DvIntentCardList',
  component: DvIntentCardList,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
## Overview
DvIntentCardList renders the typed card descriptors produced by the unified Da Vinci
intent layer (\`useDaVinciIntents\`) onto the existing Dv* card components. It is the
shared renderer for both the copilot drawer and the full-screen AI experience, and
re-emits all card actions as a single \`action\` event.
`,
      },
    },
  },
  argTypes: {
    cards: {
      control: 'object',
      description: 'DvCardDescriptor[] from `useDaVinciIntents`. Each descriptor is a `{ type, props }` pair; `type` selects which Dv* card component renders it, and `props` is spread onto that component.',
    },
    onAction: {
      action: 'action',
      description: 'Single re-emitted event for every card action, as `{ card, action }` — `card` is the originating descriptor and `action` is the child card\'s action name (e.g. `review-draft`, `change-brief`).',
    },
  },
} satisfies Meta<typeof DvIntentCardList>

export default meta
type Story = StoryObj<typeof meta>

const campaignCards: DvCardDescriptor[] = [
  {
    type: 'campaign',
    props: {
      name: 'Weekend Flash Sale',
      subject: 'Weekend Flash Sale — picked for you',
      audience: 'VIP customers',
      audienceSize: 3120,
      sendTime: 'Not scheduled',
      channel: 'Email',
      status: 'Draft',
      remaining: ['Email content', 'Send time'],
    },
  },
]

const revenueCards: DvCardDescriptor[] = [
  {
    type: 'kpis',
    props: {
      kpis: [
        { label: 'Revenue', value: '$128,420', trend: '+12.4%', trendUp: true, icon: 'dollar-sign' },
        { label: 'Orders', value: '1,284', trend: '+8.1%', trendUp: true, icon: 'shopping-cart' },
        { label: 'Avg order value', value: '$99.86', trend: '+3.9%', trendUp: true, icon: 'receipt' },
      ],
    },
  },
  {
    type: 'chart',
    props: {
      title: 'Revenue · last 7 days',
      subtitle: 'Gross',
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      series: [
        { name: 'Revenue', data: [14200, 16800, 12400, 18100, 20600, 17900, 28400] },
        { name: 'Previous 7 days', data: [12100, 13400, 15200, 14800, 16100, 15500, 21900], isComparison: true },
      ],
      unit: 'currency',
    },
  },
]

const mixedCards: DvCardDescriptor[] = [
  {
    type: 'segment',
    props: {
      name: 'VIP Customers',
      rules: ['Lifetime spend > $500', 'Ordered in the last 90 days', 'Email engagement: high'],
      estimatedSize: 3120,
    },
  },
  {
    type: 'content',
    props: {
      type: 'product',
      title: 'Aurora Trail Jacket',
      content:
        'Built for shoulder-season hikes, the Aurora Trail Jacket pairs a windproof ripstop shell with a brushed-mesh lining that breathes when the pace picks up.',
    },
  },
  {
    type: 'insight',
    props: {
      headline: 'Try a Da Vinci command',
      description: 'Ask things like "Run a campaign to VIP customers" or "How\'s revenue this week?"',
      severity: 'info',
      icon: 'sparkles',
    },
  },
]

export const CampaignResult: Story = {
  args: { cards: campaignCards },
}

/** Figures followed by a chart are drawn as one card. */
export const RevenueResult: Story = {
  args: { cards: revenueCards },
}

/** A figure followed by the page that breaks it down is one card too. */
export const FigureWithPage: Story = {
  args: {
    cards: [
      { type: 'kpis', props: { kpis: [{ label: 'Ad spend', value: '$25,200', trend: '+8.7%' }] } },
      { type: 'place', props: { places: [{ id: 'analytics/profit', label: 'Profit', trail: 'Analytics › Profit', about: '', locked: false }] } },
    ],
  },
}

export const NeedsAttention: Story = {
  args: { cards: [{ type: 'today', props: { rows: todayRows({ toSend: 168, returns: 8, paymentDue: 5, toAnswer: 9, low: 19 }) } }] },
}

export const MixedCards: Story = {
  args: { cards: mixedCards },
}
