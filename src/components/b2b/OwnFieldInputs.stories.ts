import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { constrain } from '@/stories/decorators'
import type { OwnField } from '@/b2b/ownFields'
import MpFormGrid from '@/components/MpFormGrid.vue'
import OwnFieldInputs from './OwnFieldInputs.vue'

const fields: OwnField[] = [
  { id: 'territory', label: 'Sales territory', on: 'company', type: 'choice', options: ['North', 'East', 'South', 'West'], buyer: false, required: true },
  { id: 'bays', label: 'Service bays', on: 'company', type: 'number', options: [], buyer: true, required: false },
  { id: 'since', label: 'Customer since', on: 'company', type: 'date', options: [], buyer: false, required: false },
  { id: 'fleet', label: 'Has a fleet', on: 'company', type: 'yesno', options: [], buyer: true, required: false },
]
const meta = {
  title: 'Product/B2B/OwnFieldInputs',
  component: OwnFieldInputs,
  tags: ['autodocs'],
  decorators: [constrain('wide')],
  parameters: { docs: { description: { component: `### Overview
The store's own fields (Commerce › B2B › B2B Settings › Custom fields) in a form of the team's: on a company, or an order staff take.

**How it behaves:** put it in an \`MpFormGrid\`; each field is one of the grid's own. The rules are in \`src/b2b/ownFields.ts\`.` } } },
  args: { fields, modelValue: { territory: 'North', bays: '8' } },
  render: (args) => ({
    components: { MpFormGrid, OwnFieldInputs },
    setup: () => ({ args, values: ref(args.modelValue) }),
    template: '<MpFormGrid :cols="2"><OwnFieldInputs v-bind="args" v-model="values" /></MpFormGrid>',
  }),
} satisfies Meta<typeof OwnFieldInputs>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
/** Somebody tried to save it. */
export const Missing: Story = { args: { modelValue: { bays: 'eight' }, problems: { territory: 'Choose one.', bays: 'Enter a number.' } } }
