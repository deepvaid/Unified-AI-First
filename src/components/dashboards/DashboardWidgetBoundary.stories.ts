import { defineComponent } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import DashboardWidgetBoundary from './DashboardWidgetBoundary.vue'

/** A card that cannot be drawn. */
const Broken = defineComponent({ props: { shown: Boolean }, setup: (props) => () => { if (!props.shown) throw new Error('No figures'); return 'Shown' } })

const meta = {
  title: 'Product/Dashboards/DashboardWidgetBoundary',
  component: DashboardWidgetBoundary,
  tags: ['autodocs'],
  parameters: { docs: { description: { component: `
One widget that cannot be shown says so in its own place, with a way to try again and to remove it. The rest of the
dashboard goes on.
  ` } } },
  args: { title: 'Revenue over time', default: () => undefined },
  render: (args) => ({
    components: { DashboardWidgetBoundary, Broken },
    setup: () => {
      // What it reports is the point of this story, not a fault in it.
      const report = console.error
      console.error = (...parts: unknown[]) => { if (!(parts[0] instanceof Error && parts[0].message === 'No figures')) report(...parts) }
      return { args }
    },
    template: '<div style="width: 420px; height: 320px"><DashboardWidgetBoundary :title="args.title"><Broken /></DashboardWidgetBoundary></div>',
  }),
} satisfies Meta<typeof DashboardWidgetBoundary>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
