import type { Meta, StoryObj } from '@storybook/vue3'
import FormThumb from './FormThumb.vue'
import { formFromTemplate } from '@/stores/useForms'
import { formTemplate } from '@/marketing/formTemplates'
import { constrain } from '@/stories/decorators'

const discount = formFromTemplate(formTemplate('first-order-discount')!)

const meta = {
  title: 'Product/Marketing/FormThumb',
  component: FormThumb,
  tags: ['autodocs'],
  parameters: {
    docs: { description: { component: 'A sign-up form drawn from its own blocks on its own background: small (`sm`) beside its name in the Forms list, where it is hidden from assistive tech, and full size in the form’s preview. The colors are the merchant’s, the same in either theme.' } },
  },
  args: { form: discount },
  decorators: [constrain('narrow')],
} satisfies Meta<typeof FormThumb>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Beside a name in a table. */
export const Small: Story = { args: { size: 'sm' } }

/** A form on a light background takes dark words. */
export const LightForm: Story = { args: { form: { ...discount, design: { ...discount.design, backgroundColor: '#FFFFFF' } } } }
