import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import { seedRecord } from '@/partners/seeds'
import PartnerWorkField from './PartnerWorkField.vue'

const meta = {
  title: 'Product/Partners/PartnerWorkField',
  component: PartnerWorkField,
  tags: ['autodocs'],
  decorators: [constrain('dialog')],
  args: { modelValue: seedRecord('quillmark', new Date()).profile!.fields.work.slice(0, 2), hue: 'violet' },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The stores an agency built, on its profile form: a picture, the store and what was done for it, up to three. A store without a
picture is drawn in the agency's own colour.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerWorkField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** While Maropost has the profile. */
export const Disabled: Story = { args: { disabled: true } }

export const Empty: Story = { args: { modelValue: [] } }
