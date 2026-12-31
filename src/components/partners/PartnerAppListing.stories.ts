import type { Meta, StoryObj } from '@storybook/vue3'
import { seedRecord } from '@/partners/seeds'
import PartnerAppListing from './PartnerAppListing.vue'

const meta = {
  title: 'Product/Partners/PartnerAppListing',
  component: PartnerAppListing,
  tags: ['autodocs'],
  args: { app: seedRecord('quillmark', new Date()).apps[0]! },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
Everything an app's listing says: pictures, what it does, its plans, the store data it uses and where to get help. The
app store shows it to merchants, and Maropost's reviewer reads the same. The default slot follows the description (its
reviews); \`side\` is at the end of the narrow column, which is as tall as the listing, so what is there can stay in view.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerAppListing>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** One picture and one plan: no small pictures to choose from. */
export const Small: Story = { args: { app: seedRecord('quillmark', new Date()).apps[4]! } }
