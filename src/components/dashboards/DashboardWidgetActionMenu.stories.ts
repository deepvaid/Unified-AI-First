import type { Meta, StoryObj } from '@storybook/vue3'
import { overlayDocs } from '@/stories/decorators'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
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
          'What the kebab of every target dashboard widget holds: Expand, Edit, View report, Move earlier and Move later where widgets can be moved (`movable`), a Size S/M/L/XL preset row (`currentSize` highlighted; none when the widget has a custom dragged size), and Remove. It is the items only: the kebab is the card\'s (`MpWidgetCard`, slot `#menu`), and these stories put the items in a plain `MpRowActionsMenu` and open it on mount.',
      },
    },
  },
  args: {
    currentSize: 'M',
    movable: { earlier: true, later: true },
  },
  argTypes: {
    movable: { control: 'object', description: 'Which ways the widget can still be moved; leave it out where widgets cannot be.' },
    currentSize: {
      control: 'select',
      options: ['S', 'M', 'L', 'XL', null],
      description: 'Highlighted size preset; null when the widget was dragged to a custom size',
    },
  },
  render: (args) => ({
    components: { DashboardWidgetActionMenu, MpRowActionsMenu },
    setup: () => ({ args }),
    template: `
      <div style="min-height:400px;display:flex;align-items:flex-start;justify-content:flex-end;max-width:480px;">
        <MpRowActionsMenu ariaLabel="Widget actions" itemLabel="Revenue Over Time">
          <DashboardWidgetActionMenu v-bind="args" />
        </MpRowActionsMenu>
      </div>
    `,
  }),
} satisfies Meta<typeof DashboardWidgetActionMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  parameters: overlayDocs('500px'),
  play: async ({ canvasElement }) => openMenu(canvasElement),
}

export const CustomSize: Story = {
  args: {
    currentSize: null,
  },
  parameters: overlayDocs('500px'),
  play: async ({ canvasElement }) => openMenu(canvasElement),
}
