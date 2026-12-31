import type { Meta, StoryObj } from '@storybook/vue3'
import PartnerFigures from './PartnerFigures.vue'

const meta = {
  title: 'Product/Partners/PartnerFigures',
  component: PartnerFigures,
  tags: ['autodocs'],
  args: {
    figures: [
      { label: 'App revenue', icon: 'blocks', period: 'December 2026', value: '$4,092', subStat: '481 stores use your apps', trend: '+8% on November', trendPositive: true },
      { label: 'Commission', icon: 'handshake', period: 'December 2026', value: '$1,189', subStat: '5 customers you referred', trend: '−3% on November', trendPositive: false },
      { label: 'Next payout', icon: 'landmark', period: 'Jan 15, 2027', value: '$5,281', subStat: 'For December 2026' },
      { label: 'Earned this year', icon: 'wallet', period: '2026', value: '$35,833' },
    ],
  },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
A page's main figures: cards side by side, as many as fit. On a phone they are lines of one card, so the page's own work is
not a screen further down.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerFigures>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
