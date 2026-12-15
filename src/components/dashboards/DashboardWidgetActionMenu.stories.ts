import type { Meta, StoryObj } from '@storybook/vue3'
import { overlayDocs } from '@/stories/decorators'
import DashboardWidgetActionMenu from './DashboardWidgetActionMenu.vue'

/** The menu is the subject, so each story opens it on mount. */
async function openMenu(canvasElement: HTMLElement) {
  await new Promise(resolve => setTimeout(resolve, 300))
  canvasElement.querySelector<HTMLElement>('.mp-row-actions__trigger')?.click()
}

const meta = {
  title: 'Product/Dashboards/DashboardWidgetActionMenu',
  component: DashboardWidgetActionMenu,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Unified kebab menu for every dashboard widget card: Expand, Edit, View report, a Size S/M/L/XL preset row (`currentSize` highlighted; none when the widget has a custom dragged size), and Remove. The stories open the menu on mount. The trigger is `component.widget.actionSize` (32), smaller than the 40px control baseline because it floats over the card rather than sitting in a control row.',
      },
    },
  },
  args: {
    widgetTitle: 'Revenue Over Time',
    currentSize: 'M',
  },
  argTypes: {
    widgetTitle: { control: 'text', description: 'Used for the aria-label on the activator button' },
    currentSize: {
      control: 'select',
      options: ['S', 'M', 'L', 'XL', null],
      description: 'Highlighted size preset; null when the widget was dragged to a custom size',
    },
  },
  render: (args) => ({
    components: { DashboardWidgetActionMenu },
    setup: () => ({ args }),
    template: `
      <div style="min-height:320px;display:flex;align-items:flex-start;justify-content:flex-end;max-width:480px;">
        <DashboardWidgetActionMenu v-bind="args" />
      </div>
    `,
  }),
} satisfies Meta<typeof DashboardWidgetActionMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  parameters: overlayDocs('420px'),
  play: async ({ canvasElement }) => openMenu(canvasElement),
}

export const CustomSize: Story = {
  args: {
    currentSize: null,
  },
  parameters: overlayDocs('420px'),
  play: async ({ canvasElement }) => openMenu(canvasElement),
}
