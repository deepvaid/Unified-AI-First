import type { Meta, StoryObj } from '@storybook/vue3'
import { PIN_ISSUE_TEXT } from '@/merchandising/pinHealth'
import MerchPinIssues from './MerchPinIssues.vue'

const meta = {
  title: 'Product/Merchandising/MerchPinIssues',
  component: MerchPinIssues,
  tags: ['autodocs'],
  parameters: { docs: { description: { component: 'The pins that no longer work, above the pinned products of a collection or a search: why, and a product to pin in their place. The rules are in `src/merchandising/pinHealth.ts`.' } } },
  args: {
    pins: [
      { id: 'a', title: 'Velvet Party Dress in Plum', why: PIN_ISSUE_TEXT.deleted, replacement: { id: 'x', title: 'Quilted Liner Jacket in Olive' } },
      { id: 'b', title: 'Cashmere Crew Sweater in Oat', why: PIN_ISSUE_TEXT.sold_out, replacement: { id: 'y', title: 'Wide-Leg Linen Trousers' } },
      { id: 'c', title: 'Silk Camisole in Ivory', why: PIN_ISSUE_TEXT.left },
    ],
  },
} satisfies Meta<typeof MerchPinIssues>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** One pin, with nothing left in the collection to take its place. */
export const OnePin: Story = { args: { pins: [{ id: 'c', title: 'Silk Camisole in Ivory', why: PIN_ISSUE_TEXT.left }] } }
