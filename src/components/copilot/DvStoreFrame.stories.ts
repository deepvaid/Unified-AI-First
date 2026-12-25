import type { Meta, StoryObj } from '@storybook/vue3'
import { fn } from 'storybook/test'
import { buildingSteps } from '@/storeMaker/conversation'
import { SAMPLE_IDEAS, sampleBranded, sampleWithSet } from './storeMakerStoryFixtures'
import DvStoreFrame from './DvStoreFrame.vue'

const brief = sampleWithSet()

const meta = {
  title: 'Product/Da Vinci/DvStoreFrame',
  component: DvStoreFrame,
  tags: ['autodocs'],
  args: { brand: brief.brand!, steps: buildingSteps(brief), onLaunch: fn(), onUndo: fn(), onPublish: fn() },
  render: (args) => ({ components: { DvStoreFrame }, setup: () => ({ args }), template: '<DvStoreFrame v-bind="args" style="height: 560px" />' }),
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The store Da Vinci made, live: its own storefront in a frame, with its address, a desktop / phone switch and
**Launch** above it. The desktop view is drawn 1280px wide and scaled to the room there is, so the merchant sees the
layout shoppers get, not a tablet's. While the store is being built, and until its page says it is drawn, the brand
covers the frame and lists what is being done.

Once the store is open, a change is a **draft**: the frame shows it, the chip says so, and **Undo** and **Publish**
take the place of Launch. With nothing to publish the \`open\` slot leads to the store. \`look\` brings the part that
changed into view.

The frame needs the running app (\`src\` is a storefront address), so these stories show the cover. See the whole thing at **Da Vinci › Store maker**.
`,
      },
    },
  },
} satisfies Meta<typeof DvStoreFrame>

export default meta
type Story = StoryObj<typeof meta>

/** Being built: no address yet, and Launch waits. */
export const Default: Story = {}

/** Another brand: the cover takes its color and lettering. */
export const AnotherBrand: Story = { args: { brand: sampleBranded({ idea: SAMPLE_IDEAS.soda, name: 'Loud Water', feel: 'bold' }).brand! } }

/** Coming back to a store that is made: its address is known while the page loads. */
export const Loading: Story = { args: { domain: 'softkiln.maropost.store', steps: [] } }

/** Not open yet, after a change: Undo beside Launch. */
export const ChangedBeforeLaunch: Story = { args: { domain: 'softkiln.maropost.store', steps: [], changes: 1 } }

/** Open, with changes shoppers do not have yet. */
export const Draft: Story = { args: { domain: 'softkiln.maropost.store', steps: [], opened: true, draft: true, changes: 2 } }
