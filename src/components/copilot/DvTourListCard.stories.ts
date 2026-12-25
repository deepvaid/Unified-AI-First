import type { Meta, StoryObj } from '@storybook/vue3'
import DvTourListCard from './DvTourListCard.vue'
import type { DvTourRef } from '@/composables/useDaVinciIntents'
import { constrain, measure } from '@/stories/decorators'
import { allTours } from '@/tour/tour'

const TOURS: DvTourRef[] = allTours().map((tour) => ({ id: tour.id, name: tour.name, steps: tour.steps.length, pitch: tour.line, locked: false }))
const B2B = TOURS.find((tour) => tour.id === 'b2b')!
const PROFIT = TOURS.find((tour) => tour.id === 'profit')!

const meta = {
  title: 'Product/Da Vinci/DvTourListCard',
  component: DvTourListCard,
  tags: ['autodocs'],
  args: { tours: TOURS },
  argTypes: {
    tours: { control: 'object', description: 'The tours offered: all of them, or the one asked about.' },
  },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The guided tours Da Vinci offers. Asked to be shown around ("show me around", "give me a tour") it
lists every tour; asked how one thing works ("how does B2B ordering work?") it offers the tour that
covers it. The whole row is the button ("Start the B2B tour") and begins the tour at its first step: the tour card (\`DemoTourCard\`) then leads from
page to page. The tours and their steps are \`src/tour/tour.ts\`.

A tour whose pages the account's plan does not include is named and marked **Not in this plan**, and
cannot be pressed.
`,
      },
    },
  },
  decorators: [constrain('dialog')],
} satisfies Meta<typeof DvTourListCard>

export default meta
type Story = StoryObj<typeof meta>

/** "Show me around": every tour. */
export const Default: Story = {}

/** "How does B2B ordering work?": the one tour that covers it. */
export const OneTour: Story = { args: { tours: [B2B] } }

/** An account without Commerce: the tours that need it are marked, and the one it can take still starts. */
export const SomeLocked: Story = {
  args: { tours: TOURS.map((tour) => (tour.id === 'profit' ? tour : { ...tour, locked: true, missing: 'Commerce Cloud' })) },
}

/** In the docked drawer or on a phone. */
export const Narrow: Story = {
  args: { tours: [PROFIT, B2B] },
  render: (args) => ({
    components: { DvTourListCard },
    setup: () => ({ args, narrow: measure.narrow }),
    template: '<div :style="{ width: narrow }"><DvTourListCard v-bind="args" /></div>',
  }),
}
