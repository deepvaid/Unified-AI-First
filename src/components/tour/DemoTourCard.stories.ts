import type { Meta, StoryObj } from '@storybook/vue3'
import { B2B_TOUR, PROFIT_TOUR } from '@/tour/tour'
import DemoTourCard from './DemoTourCard.vue'

const review = B2B_TOUR.steps[2]!

const meta = {
  title: 'Product/Tour/DemoTourCard',
  component: DemoTourCard,
  tags: ['autodocs'],
  argTypes: {
    mode: { control: 'inline-radio', options: ['offer', 'step', 'closing'] },
    small: { control: 'boolean' },
    first: { control: 'boolean' },
    last: { control: 'boolean' },
  },
  args: {
    mode: 'step',
    tourName: B2B_TOUR.name,
    count: '3 of 7',
    side: review.side,
    title: review.title,
    body: review.body,
  },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The card of a guided tour. A link with \`?tour=b2b\` (or \`profit\`, \`marketplaces\`, \`subscriptions\`) offers that tour; the card then names each step
as the visitor is taken from page to page, in the storefront and in the admin, and closes with where to
go next. The steps and their words are \`src/tour/tour.ts\`; what each step opens is
\`src/stores/useDemoTour.ts\`; \`DemoTourHost\` docks the card at the bottom of the window, once, in
\`App.vue\`.

It is not a modal: nothing is dimmed, focus stays where it was and the page works under it. A step
change is announced politely. It can be shrunk to a pill when it is in the way, and a new step opens
it again.

Tokens: \`component.coachmark.*\` (width 320, touch target 44).
`,
      },
    },
  },
} satisfies Meta<typeof DemoTourCard>

export default meta
type Story = StoryObj<typeof meta>

/** A step in the admin, with Back and Next. */
export const Default: Story = {}

/** Before it starts: what a `?tour=b2b` link shows on any page but Da Vinci's, which has its own button. */
export const Offer: Story = {
  args: { mode: 'offer', title: `Take the ${B2B_TOUR.name}`, body: B2B_TOUR.pitch },
}

/** The first step has nothing to go back to. */
export const FirstStep: Story = {
  args: { count: '1 of 7', side: B2B_TOUR.steps[0]!.side, title: B2B_TOUR.steps[0]!.title, body: B2B_TOUR.steps[0]!.body, first: true },
}

/** A step where the tour did something for the visitor says what. */
export const WithNote: Story = {
  args: {
    count: '4 of 7',
    side: B2B_TOUR.steps[3]!.side,
    title: B2B_TOUR.steps[3]!.title,
    body: B2B_TOUR.steps[3]!.body,
    note: 'You are signed in as Northside Tire & Brake, an approved business account.',
  },
}

/** The last step finishes the tour. */
export const LastStep: Story = {
  args: { count: '7 of 7', side: B2B_TOUR.steps[6]!.side, title: B2B_TOUR.steps[6]!.title, body: B2B_TOUR.steps[6]!.body, last: true },
}

/** After the last step: where to go next. */
export const Closing: Story = {
  args: { mode: 'closing', title: B2B_TOUR.closing.title, body: B2B_TOUR.closing.body },
}

/** A tour of the admin alone: every step is on the same side, and one says what the tour filled in. */
export const AdminOnlyTour: Story = {
  args: {
    tourName: PROFIT_TOUR.name,
    count: '3 of 5',
    side: PROFIT_TOUR.steps[2]!.side,
    title: PROFIT_TOUR.steps[2]!.title,
    body: PROFIT_TOUR.steps[2]!.body,
    note: 'Sample operating costs and a tax rate are filled in.',
  },
}

/** Shrunk to its pill, out of the page's way. */
export const Shrunk: Story = {
  args: { small: true },
}
