import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import WidgetLibraryStep from './WidgetLibraryStep.vue'

const meta = {
  title: 'Product/Dashboards/Wizard/WidgetLibraryStep',
  component: WidgetLibraryStep,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
Step 1 of Add widget: the two ways to make a widget, side by side, then the ready-made ones from
\`WIDGET_LIBRARY\`. Each card is drawn with what the widget would show on this dashboard, worked out when the card
comes into view (\`WidgetLibraryCard\`, \`WidgetSketchView\`). The search and the filter stay at the top while the
cards scroll.

It emits \`select\` (a \`DashboardWidgetLibraryEntry\`), \`createWithAi\` and \`build\` (the widget builder).
        `,
      },
    },
  },
  args: { accountId: '2000290', filters: { rangePreset: 'last_30_days', grain: 'daily', comparison: 'previous_period' } },
  render: (args) => ({
    components: { WidgetLibraryStep },
    setup() {
      const selected = ref('')
      return { args, selected }
    },
    template: `
      <div style="max-width:600px;">
        <div v-if="selected" class="text-body-2 text-medium-emphasis mb-3">Selected: {{ selected }}</div>
        <WidgetLibraryStep v-bind="args" @select="selected = $event.title" />
      </div>
    `,
  }),
} satisfies Meta<typeof WidgetLibraryStep>

export default meta
type Story = StoryObj<typeof meta>

/** Every widget: the recommended ones first, then the rest by where they come from. */
export const Default: Story = {}

/** A dashboard with as many widgets as it can hold says so first. */
export const FullDashboard: Story = {
  args: { blocker: { reason: 'dashboard-full', limit: 32, dashboardName: 'Commerce Overview' } },
}

/** One cloud's widgets. */
export const FilteredByCategory: Story = {
  play: async ({ canvasElement }) => {
    await new Promise(resolve => setTimeout(resolve, 300))
    const chip = canvasElement.querySelector('.widget-library__category:not(:first-child)') as HTMLElement
    chip?.click()
  },
}
