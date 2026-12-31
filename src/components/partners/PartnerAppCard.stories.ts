import type { Meta, StoryObj } from '@storybook/vue3'
import { seedRecord } from '@/partners/seeds'
import { constrain } from '@/stories/decorators'
import PartnerAppCard from './PartnerAppCard.vue'

const app = seedRecord('quillmark', new Date()).apps[0]!

const meta = {
  title: 'Product/Partners/PartnerAppCard',
  component: PartnerAppCard,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  args: { name: app.name, maker: 'Quillmark Labs', look: app.look, summary: app.summary, pictures: app.pictures, plans: app.plans, reviews: app.reviews },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
An app as a store finds it in the app store: its main picture, mark, name, who makes it, one line and the price.
As a link on a phone it leaves the picture out: a list of apps is its words there. On the listing form it follows what
is being typed, and names what is missing. The sample apps' pictures are drawn in the app's own colour (\`src/partners/appArt.ts\`).
`,
      },
    },
  },
} satisfies Meta<typeof PartnerAppCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** An app that was just added. */
export const JustAdded: Story = { args: { name: 'Till Roll', summary: '', pictures: [], plans: [], reviews: [], look: { hue: 'orange', icon: 'zap' } } }
