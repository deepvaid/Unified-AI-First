import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import { sampleBranded } from './storeMakerStoryFixtures'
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
The store is open: its name and address, with the two ways on from here, the store as shoppers see it (in a new
tab) and its page in Maropost. Shown once in the conversation, after **Launch**.
`,
      },
    },
  },
} satisfies Meta<typeof DvStoreOpened>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A long name wraps; the chip keeps its place. */
export const LongName: Story = { args: { brand: { ...sampleBranded().brand!, name: 'The Little Workshop of Useful Things' }, domain: 'the-little-workshop-of-useful-things.maropost.store' } }
