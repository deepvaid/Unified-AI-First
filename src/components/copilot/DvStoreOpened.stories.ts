import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import { grid } from '@/stories/storyTemplate'
import { SAMPLE_IDEAS, sampleBranded } from './storeMakerStoryFixtures'
import DvStoreOpened from './DvStoreOpened.vue'

const manageTo = { name: 'SalesChannelDetail', params: { accountId: '2000290', channelId: 'softkiln' } }

const meta = {
  title: 'Product/Da Vinci/DvStoreOpened',
  component: DvStoreOpened,
  tags: ['autodocs'],
  decorators: [constrain('narrow')],
  args: { brand: sampleBranded().brand!, domain: 'softkiln.maropost.store', storeHref: '#', manageTo },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The store is open: its name on its own color, with the two ways on from here, the store as shoppers see it (in a new
tab) and its page in Maropost. Shown once in the conversation, after **Launch**.
`,
      },
    },
  },
} satisfies Meta<typeof DvStoreOpened>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The card is the brand's: four of them. */
export const Brands: Story = {
  render: grid({ DvStoreOpened }, Object.entries(SAMPLE_IDEAS).map(([label, idea]) => ({ label, args: { brand: sampleBranded({ idea }).brand!, domain: `${label}.maropost.store`, storeHref: '#', manageTo } }))),
}
