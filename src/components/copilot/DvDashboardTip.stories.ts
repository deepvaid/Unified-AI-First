import type { Meta, StoryObj } from '@storybook/vue3'
import DvDashboardTip from './DvDashboardTip.vue'

const meta = {
  title: 'Product/Da Vinci/DvDashboardTip',
  component: DvDashboardTip,
  tags: ['autodocs'],
  argTypes: {
    open: { control: 'boolean', description: 'Whether the tip is showing' },
  },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
"New here?": a coachmark that points a first-time visitor on the Da Vinci page at **Go to dashboard**,
the way into the application itself. Shown once per browser tab, after Da Vinci's greeting or six
seconds after the page is on screen, whichever is first (\`DaVinciExperience\` decides, and remembers
under \`mp_demo_dashboard_tip_seen\`).

It is not a modal: nothing is dimmed and focus is not moved. Place it straight after the control it
points at, inside a \`position: relative\` wrapper around the two, so its two buttons are the next Tab
stops. It stays mounted while closed, so the polite live region is there before the words arrive.

Tokens: \`component.coachmark.*\` (width 320, touch target 44, offset and arrow 12).
`,
      },
    },
  },
  // The anchor it hangs under, as on the Da Vinci page's top bar. align-items: flex-start keeps the wrapper the
  // button's height: stretched to the frame, the tip hung under the frame instead of the button.
  render: (args) => ({
    components: { DvDashboardTip },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; justify-content: flex-end; align-items: flex-start; min-height: var(--mp-component-state-minHeight);">
        <span style="position: relative; display: inline-flex;">
          <v-btn variant="outlined" size="small" rounded="pill" prepend-icon="layout-dashboard">Go to dashboard</v-btn>
          <DvDashboardTip v-bind="args" />
        </span>
      </div>
    `,
  }),
} satisfies Meta<typeof DvDashboardTip>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { open: true },
}
