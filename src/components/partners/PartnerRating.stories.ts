import type { Meta, StoryObj } from '@storybook/vue3'
import { grid } from '@/stories/storyTemplate'
import PartnerRating from './PartnerRating.vue'

const meta = {
  title: 'Product/Partners/PartnerRating',
  component: PartnerRating,
  tags: ['autodocs'],
  args: { average: 4.4, count: 7 },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
Five stars and the figure they stand for, in the app's own colours. With \`count\` it is an average and says how
many reviews it is from; without it, one review's own stars. A storefront's stars follow the store's theme
instead (StorefrontRating).
`,
      },
    },
  },
} satisfies Meta<typeof PartnerRating>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Variants: Story = {
  render: grid({ PartnerRating }, [
    { label: 'An average', args: { average: 4.4, count: 7 } },
    { label: 'One review', args: { average: 3, count: undefined } },
  ]),
}

export const Sizes: Story = {
  render: grid({ PartnerRating }, [
    { label: 'sm', args: { size: 'sm' } },
    { label: 'md', args: { size: 'md' } },
  ]),
}
