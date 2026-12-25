import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import { sampleBranded, sampleBrief } from './storeMakerStoryFixtures'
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
