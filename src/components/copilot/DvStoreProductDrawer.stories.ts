import type { Meta, StoryObj } from '@storybook/vue3'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { overlayDocs } from '@/stories/decorators'
import { SAMPLE_PHOTOS, sampleWithSet } from './storeMakerStoryFixtures'
import DvStoreProductDrawer from './DvStoreProductDrawer.vue'

const docs = overlayDocs('820px')
const brief = { ...sampleWithSet(), photos: SAMPLE_PHOTOS }

const meta = {
  title: 'Product/Da Vinci/DvStoreProductDrawer',
  component: DvStoreProductDrawer,
  tags: ['autodocs'],
  args: { modelValue: true, brief, item: { ...brief.catalog[0]!, photoIds: [SAMPLE_PHOTOS[0]!.id] }, onSave: fn(), onRemove: fn() },
  parameters: {
    ...docs,
    docs: {
      ...docs.docs,
      description: {
        component: `
## Overview
One product of a store Da Vinci is making, changed by hand: name, price, stock, choices, words, and which of the
store's photos are of it. Opened from the catalog card or the brief panel. An empty price is allowed while the
catalog is being filled in; Da Vinci asks for it before the catalog can be saved. An empty stock means the
merchant does not count that product.
`,
      },
    },
  },
} satisfies Meta<typeof DvStoreProductDrawer>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A product added by hand. */
export const NewProduct: Story = { args: { item: null } }

/** A set: its parts are in the subtitle, and the price says what they cost one by one. */
export const ASet: Story = { args: { item: brief.catalog.find((item) => item.parts)! } }

/** A price that is not one is said at once; a missing name when it is saved. */
export const WithErrors: Story = {
  args: { item: null },
  play: async ({ args }) => {
    await userEvent.type(await screen.findByLabelText('Price'), '-3')
    await userEvent.click(screen.getByRole('button', { name: 'Add product' }))
    await expect(await screen.findByText('Give it a name.')).toBeVisible()
    await expect(screen.getByText('Enter a price above 0, such as 28 or 14.50.')).toBeVisible()
    await expect(args.onSave).not.toHaveBeenCalled()
  },
}
