import type { Meta, StoryObj } from '@storybook/vue3'
import { overlayDocs } from '@/stories/decorators'
import { brandFor } from '@/storeMaker/brand'
import { SAMPLE_IDEAS, sampleBranded, sampleBrief } from './storeMakerStoryFixtures'
import DvBrandBook from './DvBrandBook.vue'

const docs = overlayDocs('760px')

const meta = {
  title: 'Product/Da Vinci/DvBrandBook',
  component: DvBrandBook,
  tags: ['autodocs'],
  args: { modelValue: true, brand: sampleBranded().brand! },
  parameters: {
    ...docs,
    docs: {
      ...docs.docs,
      description: {
        component: `
## Overview
The whole brand on one sheet, opened from its card or from the brief: the name and its line, the five colors
with their jobs, the lettering, how it talks, and all of it together on a bag, a notice bar and a button.
It is read, not edited: a change is asked for in the conversation.
`,
      },
    },
  },
} satisfies Meta<typeof DvBrandBook>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A premium brand: thin lettering, near-black, sharp corners. */
export const Premium: Story = { args: { brand: brandFor(sampleBrief(SAMPLE_IDEAS.rings)) } }
