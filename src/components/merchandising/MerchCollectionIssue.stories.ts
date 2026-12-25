import type { Meta, StoryObj } from '@storybook/vue3'
import { issueText, type CollectionIssue } from '@/merchandising/collectionHealth'
import { stack } from '@/stories/storyTemplate'
import MerchCollectionIssue from './MerchCollectionIssue.vue'

const NAMES: Record<string, string> = { a: 'High-Rise Straight Jeans', b: 'Pleated Satin Slip Skirt', c: 'Wide-Leg Linen Trousers' }
const props = (issue: CollectionIssue) => ({ issue, text: issueText(issue, 'Shopify'), nameOf: (id: string) => NAMES[id] ?? id })

const meta = {
  title: 'Product/Merchandising/MerchCollectionIssue',
  component: MerchCollectionIssue,
  tags: ['autodocs'],
  parameters: { docs: { description: { component: 'What needs a look on a smart collection: said above its settings, with the products it is about and the one press that puts it right. The rules are in `src/merchandising/collectionHealth.ts`.' } } },
  args: props({ kind: 'differs', add: ['a', 'b'], remove: ['c'] }),
} satisfies Meta<typeof MerchCollectionIssue>

export default meta
type Story = StoryObj<typeof meta>

/** The collection was changed in Shopify and the change did not come over. */
export const Default: Story = {}

/** Every kind there is. */
export const Kinds: Story = {
  render: stack({ MerchCollectionIssue }, ([
    { kind: 'unsupported', what: 'metafield conditions' },
    { kind: 'moved', to: 'collections/winter-sale' },
    { kind: 'not_in_search', products: ['a', 'b'] },
    { kind: 'empty' },
  ] as CollectionIssue[]).map((issue) => ({ label: issue.kind, args: props(issue) }))),
}
