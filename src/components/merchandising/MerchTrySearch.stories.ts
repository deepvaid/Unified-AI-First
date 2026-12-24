import type { Meta, StoryObj } from '@storybook/vue3'
import MerchTrySearch from './MerchTrySearch.vue'
import { CATALOGUE } from '@/business/catalogue'
import { productArt } from '@/business/productArt'
import type { RankedProduct } from '@/merchandising/searchPreview'
import type { MerchProduct } from '@/stores/useMerchandising'
import { surfaceFrame } from '@/stories/decorators'

const find = (word: string) => CATALOGUE.filter((item) => item.name.toLowerCase().includes(word.toLowerCase())).map((item, i) => ({
  product: { id: item.name, title: item.name, price: item.price, image: productArt(item) },
  rank: i + 1,
  pinnedTo: i === 0 ? 1 : undefined,
}) as unknown as RankedProduct<MerchProduct>)

const meta = {
  title: 'Product/Merchandising/MerchTrySearch',
  component: MerchTrySearch,
  tags: ['autodocs'],
  decorators: [surfaceFrame('440px')],
  parameters: {
    docs: { description: { component: 'Search the store from its Merchandising overview: type what a shopper would, and see the first products they get, a pinned one marked. `resultsFor` is `useMerchSearch().rowsFor`, the order Search preview shows and explains.' } },
  },
  args: { suggestions: ['helmet', 'light', 'lock'], resultsFor: find },
} satisfies Meta<typeof MerchTrySearch>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const NothingFound: Story = { args: { suggestions: ['hoverboard', 'helmet'] } }
