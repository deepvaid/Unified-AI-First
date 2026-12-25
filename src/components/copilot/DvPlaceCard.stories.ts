import type { Meta, StoryObj } from '@storybook/vue3'
import DvPlaceCard from './DvPlaceCard.vue'
import type { DvPlaceRef } from '@/composables/useDaVinciIntents'
import { constrain, measure } from '@/stories/decorators'

const PROFIT: DvPlaceRef = {
  id: 'analytics/profit',
  label: 'Profit',
  trail: 'Analytics › Profit',
  about: 'From revenue to net income, with every cost on its own line, for the business and for each sales channel and store.',
  locked: false,
  tour: { id: 'profit', name: 'Profit tour' },
}
const ORDERS: DvPlaceRef = {
  id: 'commerce/orders/sales-orders',
  label: 'Sales Orders',
  trail: 'Commerce › Orders › Sales Orders',
  about: 'Every order from every channel: find one, open it, and see what still needs doing.',
  locked: false,
}
const SUBSCRIBERS: DvPlaceRef = {
  id: 'commerce/subscriptions/subscribers',
  label: 'Subscribers',
  trail: 'Commerce › Subscriptions › Subscribers',
  about: 'Everyone on a subscription, with their next delivery and any renewal on hold or failed.',
  locked: false,
  tour: { id: 'subscriptions', name: 'Subscriptions tour' },
}
const PLANS: DvPlaceRef = {
  id: 'commerce/subscriptions/plans',
  label: 'Subscription plans',
  trail: 'Commerce › Subscriptions › Plans',
  about: 'The plans shoppers subscribe on: how often they deliver and what they save.',
  locked: false,
  tour: { id: 'subscriptions', name: 'Subscriptions tour' },
}
const PRICE_LISTS: DvPlaceRef = {
  id: 'commerce/b2b/price-lists',
  label: 'Price Lists',
  trail: 'Commerce › B2B › Price Lists',
  about: 'Prices for a group of customers, such as the trade discount the Wholesale group gets on a store.',
  locked: true,
  missing: 'Commerce Cloud or Retail Cloud',
}

const meta = {
  title: 'Product/Da Vinci/DvPlaceCard',
  component: DvPlaceCard,
  tags: ['autodocs'],
  args: { places: [ORDERS] },
  argTypes: {
    places: { control: 'object', description: 'One place, or the two that fit the request as well as each other.' },
  },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The way to a page, as Da Vinci offers it when asked in someone's own words ("take me to orders",
"where do I see profit by channel?"). One row per place: its name, the menu it is under, and
**Open** (named after the page for a screen reader). Nothing moves until the button is pressed. The places are \`src/davinci/places.ts\`; which
request means which place is \`src/davinci/wayfinding.ts\`.

- A page that belongs to a guided tour also offers **Take the tour**.
- Two pages that fit as well as each other are both offered ("subscriptions": Subscribers, or Plans).
- A page the account's plan does not include is named and marked **Not in this plan**, with no button.

The host does the opening: from the full-screen Da Vinci page it docks Da Vinci beside the page it
opens; from the docked drawer the page changes and the drawer stays.
`,
      },
    },
  },
  decorators: [constrain('dialog')],
} satisfies Meta<typeof DvPlaceCard>

export default meta
type Story = StoryObj<typeof meta>

/** One place, asked for by name. */
export const Default: Story = {}

/** A page that belongs to a guided tour offers the tour beside Open. */
export const WithTour: Story = { args: { places: [PROFIT] } }

/** Two pages fit "subscriptions" as well as each other: both are offered. */
export const TwoPlaces: Story = { args: { places: [SUBSCRIBERS, PLANS] } }

/** The account's plan does not include the page: named, marked, and not opened. */
export const Locked: Story = { args: { places: [PRICE_LISTS] } }

/** In the docked drawer or on a phone two buttons go under the place's name. */
export const Narrow: Story = {
  args: { places: [SUBSCRIBERS, PLANS] },
  render: (args) => ({
    components: { DvPlaceCard },
    setup: () => ({ args, narrow: measure.narrow }),
    template: '<div :style="{ width: narrow }"><DvPlaceCard v-bind="args" /></div>',
  }),
}
