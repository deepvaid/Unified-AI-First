import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import { grid } from '@/stories/storyTemplate'
import { blankItem } from '@/b2b/quantity'
import type { ItemTerms } from '@/b2b/quantity'
import PriceSteps from './PriceSteps.vue'

const terms = (steps: [from: number, price: string][], rule = {}): ItemTerms => ({
  usual: '8.99', currency: 'USD', offers: [{ title: 'Wholesale pricing', pct: 25, item: { ...blankItem(1), steps: steps.map(([from, price]) => ({ from, price })), ...rule } }],
})

const meta = {
  title: 'Product/B2B/PriceSteps',
  component: PriceSteps,
  tags: ['autodocs'],
  decorators: [constrain('drawer')],
  parameters: {
    docs: {
      description: {
        component: `### Overview
A product's prices by quantity, drawn as steps down from its usual price. Each bar is as tall as its price, so a step that is hardly cheaper looks it.

**Sizes:** \`md\` has the amounts and quantities, in the drawer. \`sm\` is a mark in a row that says the same in words, and is hidden from a screen reader.`,
      },
    },
  },
  args: { terms: terms([[12, '6.20'], [48, '5.40']]) },
} satisfies Meta<typeof PriceSteps>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Sizes: Story = { render: grid({ PriceSteps }, (['md', 'sm'] as const).map((size) => ({ label: size, args: { ...meta.args, size } }))) }
/** Sold in packs of 12: the prices start at quantities that can be ordered. One step is dearer than the one before. */
export const Packs: Story = { args: { terms: terms([[25, '5.90'], [60, '6.40']], { min: 12, pack: 12 }) } }
