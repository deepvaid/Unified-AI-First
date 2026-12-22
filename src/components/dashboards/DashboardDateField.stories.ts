import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { overlayDocs } from '@/stories/decorators'
import DashboardDateField from './DashboardDateField.vue'

const meta = {
  title: 'Product/Dashboards/DashboardDateField',
  component: DashboardDateField,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Start date and End date in a dashboard\'s date menu: the date field of Patterns › Form Fields (a read-only field that opens `v-date-picker`), holding a local date as `yyyy-mm-dd`. Days outside `min` and `max` cannot be picked. Click, Enter, Space or the arrow keys open the calendar; picking a day or pressing Escape closes it and gives the focus back to the field.',
      },
    },
  },
  args: {
    label: 'End date',
    modelValue: '2026-12-15',
    min: '2026-09-17',
    max: '2026-12-15',
  },
  render: (args) => ({
    components: { DashboardDateField },
    setup: () => ({ args, date: ref(args.modelValue) }),
    template: '<div style="max-width:240px"><DashboardDateField v-bind="args" v-model="date" /></div>',
  }),
} satisfies Meta<typeof DashboardDateField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The calendar as the date menu shows it: the days after the last one with data are off. */
export const CalendarOpen: Story = {
  parameters: overlayDocs('480px'),
  play: async ({ canvasElement }) => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    canvasElement.querySelector<HTMLElement>('input')?.click()
  },
}
