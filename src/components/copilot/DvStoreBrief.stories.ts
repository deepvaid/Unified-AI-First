import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import { sampleBranded, sampleBrief, sampleCataloged, sampleWithSet } from './storeMakerStoryFixtures'
import DvStoreBrief from './DvStoreBrief.vue'

const IDEA = 'Handmade mugs, bowls and vases from my small pottery studio'

const meta = {
  title: 'Product/Da Vinci/DvStoreBrief',
  component: DvStoreBrief,
  tags: ['autodocs'],
  decorators: [constrain('narrow')],
  args: { brief: sampleBranded() },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
"Your brief": what Da Vinci knows about the store so far, in three steps (Brand, Catalog, Store). It stays
beside the conversation on \`DaVinciStoreMaker\` and fills in as the merchant answers: first the facts they
gave, then the brand itself. On a phone it opens from a row above the conversation (\`hideTitle\`).
`,
      },
    },
  },
} satisfies Meta<typeof DvStoreBrief>

export default meta
type Story = StoryObj<typeof meta>

/** The brand is made and waits for the merchant's word. */
export const Default: Story = {}

/** After the first message: only what the merchant said. */
export const JustStarted: Story = { args: { brief: sampleBrief(IDEA) } }

/** Name and audience are known; there is no brand yet. */
export const FactsKnown: Story = { args: { brief: sampleBrief(IDEA, { name: 'Softkiln', audience: 'Coffee drinkers with a favorite mug', asking: 'look' }) } }

/** The brand is approved: its step is done and the catalog is next. */
export const BrandDone: Story = { args: { brief: sampleBranded({ done: ['brand'] }) } }

/** Products are in, one still without a price. Each picture opens its product. */
export const CatalogInProgress: Story = { args: { brief: sampleCataloged('Mugs are $28 and bowls $34'), editable: true } }

/** The catalog is saved, with a set in it. */
export const CatalogDone: Story = { args: { brief: { ...sampleWithSet(), done: ['brand', 'catalog'], asking: null } } }
