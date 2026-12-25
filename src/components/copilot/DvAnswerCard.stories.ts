import type { Meta, StoryObj } from '@storybook/vue3-vite'
import DvAnswerCard from './DvAnswerCard.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { pictureForSku } from '@/utils/productPicture'
import { constrain } from '@/stories/decorators'

const meta: Meta<typeof DvAnswerCard> = {
  title: 'Product/Da Vinci/DvAnswerCard',
  component: DvAnswerCard,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  parameters: {
    docs: {
      description: {
        component: `
The one card an answer of Da Vinci's brings. Head (what it is), body (the thing itself), foot (what
happened, then the buttons, the main one first). The sentence above the card says the finding; the card
never repeats it.

- \`#lead\` holds the shop's own picture: a product, an email, a journey. Not an icon for decoration.
- \`flush\` runs the body edge to edge, for rows and charts.
- \`outcome\` is what happened once a button was pressed.`,
      },
    },
  },
  args: { title: 'Order #128785', meta: 'Rohan Bhatia · Dec 24, 2026', flush: false, outcome: '' },
}
export default meta
type Story = StoryObj<typeof DvAnswerCard>

export const Default: Story = {
  render: (args) => ({
    components: { DvAnswerCard, MpStatusChip },
    setup: () => ({ args }),
    template: `<DvAnswerCard v-bind="args">
      <template #title-append><MpStatusChip status="Processing" type="order" size="sm" /></template>
      Boltline Commuter Max Electric Scooter and 3 more
      <template #actions><v-btn color="primary" variant="flat" size="small">Open order</v-btn></template>
    </DvAnswerCard>`,
  }),
}

/** Rows that open something: the whole row is the button. */
export const WithRows: Story = {
  args: { title: 'Running low', meta: undefined, flush: true },
  render: (args) => ({
    components: { DvAnswerCard, MpListRow },
    setup: () => ({ args, rows: ['SKU-10004', 'SKU-10035'].map((sku) => ({ sku, picture: pictureForSku(sku) })) }),
    template: `<DvAnswerCard v-bind="args">
      <MpListRow v-for="row in rows" :key="row.sku" variant="divided" clickable :title="row.sku" subtitle="2 left">
        <template #lead><v-img :src="row.picture" width="40" height="40" rounded="lg" alt="" /></template>
        <template #trailing><v-icon size="16">chevron-right</v-icon></template>
      </MpListRow>
      <template #actions><v-btn color="primary" variant="flat" size="small">Open Inventory</v-btn></template>
    </DvAnswerCard>`,
  }),
}

export const Done: Story = {
  args: { title: '20% off until Dec 27', meta: 'Code SAVE20', outcome: 'SAVE20 is active until Dec 27, 2026.' },
  render: (args) => ({
    components: { DvAnswerCard },
    setup: () => ({ args }),
    template: `<DvAnswerCard v-bind="args"><template #actions><v-btn variant="text" size="small" prepend-icon="undo-2">Undo</v-btn></template></DvAnswerCard>`,
  }),
}
