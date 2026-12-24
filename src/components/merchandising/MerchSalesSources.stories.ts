import type { Meta, StoryObj } from '@storybook/vue3'
import MerchSalesSources from './MerchSalesSources.vue'
import { surfaceFrame } from '@/stories/decorators'

const accent = (strength: number) => `color-mix(in srgb, var(--accent-default) ${strength}%, var(--surface-primary))`

const meta = {
  title: 'Product/Merchandising/MerchSalesSources',
  component: MerchSalesSources,
  tags: ['autodocs'],
  decorators: [surfaceFrame('440px')],
  parameters: {
    docs: { description: { component: 'Where a store’s sales came from, on its Merchandising overview: a bar cut to each source’s part over the sources in words and money (`revenueSplit` in `src/merchandising/reports.ts`).' } },
  },
  args: {
    sources: [
      { label: 'Smart collections', amount: 56048, value: '$56,048', color: accent(100) },
      { label: 'Recommendations', amount: 21632, value: '$21,632', color: accent(70) },
      { label: 'Search', amount: 19822, value: '$19,822', color: accent(45) },
      { label: 'Without Merchandising', amount: 149170, value: '$149,170', color: 'var(--border-default)' },
    ],
  },
} satisfies Meta<typeof MerchSalesSources>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
