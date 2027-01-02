import type { Meta, StoryObj } from '@storybook/vue3'
import { ALL_PARTNERS, seedRecord } from '@/partners/seeds'
import { constrain } from '@/stories/decorators'
import PartnerAppTile from './PartnerAppTile.vue'

const app = ALL_PARTNERS.flatMap((company) => seedRecord(company.id, new Date()).apps).find((one) => one.name === 'Slotwise Delivery')!

const meta = {
  title: 'Product/Partners/PartnerAppTile',
  component: PartnerAppTile,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  args: { app, to: '/' },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
An app in the app store: its picture, then its logo, name, rating, price and one line, straight on the page with no box
around them. The whole tile is one link. \`compact\` leaves the picture out on a phone, where a long list is its words.
The sample apps' pictures show each app at work in a demo store that reviewed it (\`src/partners/pictures.ts\`).
`,
      },
    },
  },
} satisfies Meta<typeof PartnerAppTile>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** In a list that is compared: who makes it is said too. */
export const WithMaker: Story = { args: { maker: 'Quillmark Labs' } }

/** The visiting store has it. */
export const OnYourStore: Story = { args: { installed: true } }

/** New in the store, with the drawing its listing still has. */
export const NoReviewsYet: Story = { args: { app: { ...app, id: '1999', name: 'Till Roll', look: { hue: 'orange', icon: 'zap' }, reviews: [] } } }
