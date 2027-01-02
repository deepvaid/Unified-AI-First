import type { Meta, StoryObj } from '@storybook/vue3'
import { overlayDocs } from '@/stories/decorators'
import DashboardWidgetAbout from './DashboardWidgetAbout.vue'

const meta = {
  title: 'Product/Dashboards/DashboardWidgetAbout',
  component: DashboardWidgetAbout,
  tags: ['autodocs'],
  parameters: { ...overlayDocs(), docs: { ...overlayDocs().docs, description: { component: 'How a widget’s figure is worked out, from the card’s menu.' } } },
  args: {
    modelValue: true,
    title: 'Return rate',
    description: 'Refund rate: orders refunded in full or in part.',
    facts: [
      { label: 'Comes from', value: 'Orders' },
      { label: 'Only', value: 'Online Store' },
      { label: 'Covers', value: 'Last 30 days' },
      { label: 'Compared with', value: 'previous 30 days' },
      { label: 'Updated', value: '2m ago' },
    ],
  },
} satisfies Meta<typeof DashboardWidgetAbout>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
