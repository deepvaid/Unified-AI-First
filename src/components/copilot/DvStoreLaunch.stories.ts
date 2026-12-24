import type { Meta, StoryObj } from '@storybook/vue3'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { overlayDocs } from '@/stories/decorators'
import { sampleCataloged, sampleWithSet } from './storeMakerStoryFixtures'
import DvStoreLaunch from './DvStoreLaunch.vue'

const docs = overlayDocs('680px')

const meta = {
  title: 'Product/Da Vinci/DvStoreLaunch',
  component: DvStoreLaunch,
  tags: ['autodocs'],
  args: { modelValue: true, brief: sampleWithSet(), domain: 'softkiln.maropost.store', payments: ['Credit or debit card', 'Apple Pay', 'Google Pay'], onLaunch: fn(), onRead: fn() },
  parameters: {
    ...docs,
    docs: {
      ...docs.docs,
      description: {
        component: `
## Overview
The last look before a store Da Vinci made opens to shoppers: its address, what it sells, how shoppers pay, what
delivery costs, and the pages Da Vinci wrote that nobody has read yet. Every line says what is true now. Opening the
store is the merchant's word alone: saying "launch" in the conversation leads here.
`,
      },
    },
  },
} satisfies Meta<typeof DvStoreLaunch>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** No way to pay is set up: it says so, and does not stop the merchant. */
export const NoPayments: Story = { args: { payments: [] } }

/** Stock is not counted. */
export const StockNotCounted: Story = { args: { brief: sampleCataloged('Mugs are $28, bowls $34 and vases $62') } }

/** Reading a page closes the list and shows the page in the store. */
export const ReadingAPage: Story = {
  play: async ({ args }) => {
    await userEvent.click(await screen.findByRole('button', { name: 'Read Terms' }))
    await expect(args.onRead).toHaveBeenCalledWith('terms-of-service')
  },
}
