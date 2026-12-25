import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import { grid } from '@/stories/storyTemplate'
import { brandFor } from '@/storeMaker/brand'
import { SAMPLE_IDEAS, sampleBranded, sampleBrief } from './storeMakerStoryFixtures'
import DvBrandCard from './DvBrandCard.vue'

const meta = {
  title: 'Product/Da Vinci/DvBrandCard',
  component: DvBrandCard,
  tags: ['autodocs'],
  decorators: [constrain('dialog')],
  args: { brand: sampleBranded().brand! },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
A brand Da Vinci made, on one card: the name set in the brand's own lettering on its own color, the other
colors stacked beside it like paint chips, and what it stands for in three lines. It appears in the
conversation each time the brand changes, and an earlier card keeps showing the brand as it was then.

The colors on the board are the merchant's, not the design system's. Every fill comes with an ink that
reads on it at 4.5:1 or better (\`src/storeMaker/colors.ts\`), whatever color was picked.
`,
      },
    },
  },
} satisfies Meta<typeof DvBrandCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The board alone, as the brief panel shows it. */
export const Small: Story = { args: { size: 'sm' }, decorators: [constrain('narrow')] }

/** The same card in four brands: each brings its own colors, lettering and corners. */
export const Brands: Story = {
  render: grid({ DvBrandCard }, Object.entries(SAMPLE_IDEAS).map(([label, idea]) => ({ label, args: { brand: brandFor(sampleBrief(idea)) } }))),
}

/** A long name wraps on the board; it is never cut. */
export const LongName: Story = {
  args: { brand: brandFor(sampleBrief(SAMPLE_IDEAS.pottery, { name: 'The Wednesday Evening Pottery Club' })) },
}
