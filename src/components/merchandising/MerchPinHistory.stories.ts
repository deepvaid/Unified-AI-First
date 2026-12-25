import type { Meta, StoryObj } from '@storybook/vue3'
import { overlayDocs } from '@/stories/decorators'
import MerchPinHistory from './MerchPinHistory.vue'

const NAMES: Record<string, string> = { a: 'Wrap Midi Dress in Emerald', b: 'Pleated Satin Slip Skirt', c: 'Quilted Liner Jacket in Olive' }

const meta = {
  title: 'Product/Merchandising/MerchPinHistory',
  component: MerchPinHistory,
  tags: ['autodocs'],
  parameters: { docs: { description: { component: 'The last ten saves of a pinning rule. Restore puts one back in the editor, and Save makes it the rule.' } } },
  args: {
    modelValue: true,
    nameOf: (id: string) => NAMES[id] ?? id,
    history: [
      { at: 'Dec 25, 2026 at 4:13 PM', by: 'Sam Lee', pinnedProductIds: ['b', 'a'] },
      { at: 'Dec 21, 2026 at 9:40 AM', by: 'Sam Lee', pinnedProductIds: ['a', 'b'] },
      { at: 'Dec 2, 2026', pinnedProductIds: ['a', 'c'] },
    ],
  },
} satisfies Meta<typeof MerchPinHistory>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = { parameters: overlayDocs() }

/** Before the first save. */
export const Empty: Story = { parameters: overlayDocs(), args: { history: [] } }
