import type { Meta, StoryObj } from '@storybook/vue3'
import { expect, fn, userEvent, within } from 'storybook/test'
import { constrain } from '@/stories/decorators'
import { grid } from '@/stories/storyTemplate'
import { ART_SHAPES } from '@/storeMaker/productArt'
import { SAMPLE_PHOTOS, sampleBranded, sampleCataloged, sampleWithSet } from './storeMakerStoryFixtures'
import DvStoreCatalog from './DvStoreCatalog.vue'

const full = sampleWithSet()
const partly = sampleCataloged('Mugs are $28 and bowls $34')

const meta = {
  title: 'Product/Da Vinci/DvStoreCatalog',
  component: DvStoreCatalog,
  tags: ['autodocs'],
  decorators: [constrain('dialog')],
  args: { items: full.catalog, photos: [], brand: full.brand!, editable: true, onEdit: fn(), onAdd: fn() },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The products of a store Da Vinci is making. A product shows its photo, or a drawing of it in the brand's colors
until it has one (\`src/storeMaker/productArt.ts\`), its price, its choices and its stock. One without a price says
so. A set is drawn from its parts and shows what they cost one by one.

In the conversation the newest card is live: pressing a product opens it (\`DvStoreProductDrawer\`). The cards
before it shrink to \`size="sm"\`, the same strip the brief panel uses.
`,
      },
    },
  },
} satisfies Meta<typeof DvStoreCatalog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Change Bowl, $34' }))
    await expect(args.onEdit).toHaveBeenCalledWith(full.catalog[1]!.id)
  },
}

/** Prices so far: what is missing is marked on the product. */
export const PriceNeeded: Story = { args: { items: partly.catalog, brand: partly.brand! } }

/** Photos take the place of the drawings, product by product. */
export const WithPhotos: Story = {
  args: { items: full.catalog.map((item, index) => (index < 2 ? { ...item, photoIds: [SAMPLE_PHOTOS[index]!.id] } : item)), photos: SAMPLE_PHOTOS },
}

/** The strip: up to four pictures, then "+N". */
export const Small: Story = {
  decorators: [constrain('narrow')],
  args: { size: 'sm', items: [...full.catalog, ...partly.catalog.map((item) => ({ ...item, id: `x${item.id}` }))] },
}

const brand = sampleBranded().brand!
/** Every drawing there is. The colors turn with a product's place in the catalog. */
export const Drawings: Story = {
  decorators: [],
  render: grid({ DvStoreCatalog }, [{
    label: 'All drawings',
    args: { brand, photos: [], editable: false, items: ART_SHAPES.filter((shape) => shape !== 'set').map((art, index) => ({ id: `d${index}`, name: art.charAt(0).toUpperCase() + art.slice(1), description: '', price: 20 + index, stock: null, option: null, photoIds: [], art })) },
  }], { columns: '1fr' }),
}
