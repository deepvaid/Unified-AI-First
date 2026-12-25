import type { Meta, StoryObj } from '@storybook/vue3-vite'
import DvTodayRows from './DvTodayRows.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import { todayRows } from '@/davinci/today'
import { constrain } from '@/stories/decorators'

const meta = {
  title: 'Product/Da Vinci/DvTodayRows',
  component: DvTodayRows,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  args: { rows: todayRows({ toSend: 168, returns: 8, paymentDue: 5, toAnswer: 9, low: 19 }) },
  render: (args) => ({
    components: { DvTodayRows, MpWidgetCard },
    setup: () => ({ args }),
    template: '<MpWidgetCard title="Today"><DvTodayRows v-bind="args" /></MpWidgetCard>',
  }),
} satisfies Meta<typeof DvTodayRows>
export default meta
type Story = StoryObj<typeof meta>

/** In the widget card of Da Vinci's landing page. */
export const Default: Story = {}
