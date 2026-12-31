import type { Meta, StoryObj } from '@storybook/vue3'
import { overlayDocs } from '@/stories/decorators'
import { seedRecord } from '@/partners/seeds'
import PartnerInstallDialog from './PartnerInstallDialog.vue'

const meta = {
  title: 'Product/Partners/PartnerInstallDialog',
  component: PartnerInstallDialog,
  tags: ['autodocs'],
  args: { modelValue: true, app: seedRecord('quillmark', new Date()).apps[0]!, charge: 24 },
  parameters: {
    docs: {
      ...overlayDocs().docs,
      description: {
        component: `
## Overview
Installing an app, or moving it to another plan: which plan, what it may do with the store's data, and what it adds to the
Maropost bill. The store pays Maropost, never the partner, so no payment details are asked for.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerInstallDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The store has it already and looks at another plan. */
export const ChangePlan: Story = { args: { current: 'starter', charge: 43 } }
