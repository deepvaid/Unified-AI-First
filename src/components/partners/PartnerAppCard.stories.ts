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
  args: { appId: app.id, name: app.name, maker: 'Quillmark Labs', look: app.look, summary: app.summary, pictures: app.pictures, plans: app.plans, reviews: app.reviews },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
An app beside its listing form: its main picture, logo, name, who makes it, one line and the price. It follows what is
being typed, and names what is missing. In the app store itself an app is a \`PartnerAppTile\`.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerAppCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** An app that was just added. */
export const JustAdded: Story = { args: { appId: '1999', name: 'Till Roll', summary: '', pictures: [], plans: [], reviews: [], look: { hue: 'orange', icon: 'zap' } } }
