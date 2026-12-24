import type { Meta, StoryObj } from '@storybook/vue3'
import ProductShopPreview from './ProductShopPreview.vue'
import { surfaceFrame } from '@/stories/decorators'

const meta = {
  title: 'Product/Products/ProductShopPreview',
  component: ProductShopPreview,
  tags: ['autodocs'],
  decorators: [surfaceFrame('320px')],
  parameters: {
    docs: { description: { component: 'The product being written, as its tile in the shop, beside the product form. It fills in as the form does; an empty part shows where it will go. Always light, as a shop is.' } },
  },
  args: {
    title: 'Organic Cotton Tee', subtitle: 'Women’s crewneck tee', price: '$34.00', storeName: 'Northfold (demo)',
    description: 'A soft, midweight tee in organic cotton jersey with a clean crew neck. It keeps its shape wash after wash.',
    options: [
      { name: 'Color', values: ['White', 'Black', 'Sage'], swatches: { White: '#f5f5f0', Black: '#1a1a1a', Sage: '#a3b18a' } },
      { name: 'Size', values: ['XS', 'S', 'M', 'L', 'XL', '2XL'] },
    ],
  },
} satisfies Meta<typeof ProductShopPreview>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const NothingTypedYet: Story = { args: { title: '', subtitle: '', price: '', description: '', storeName: undefined, options: [] } }
