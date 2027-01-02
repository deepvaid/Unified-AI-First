import type { Meta, StoryObj } from '@storybook/vue3'
import { seedRecord } from '@/partners/seeds'
import PartnerAppPicture from './PartnerAppPicture.vue'

const apps = seedRecord('quillmark', new Date()).apps
const named = (name: string) => apps.find((app) => app.name === name)!

const meta = {
  title: 'Product/Partners/PartnerAppPicture',
  component: PartnerAppPicture,
  tags: ['autodocs'],
  args: { app: named('Slotwise Delivery') },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
An app in a table: small, at work in a store, with its logo on the corner that none of the apps' screens reach. My apps and Maropost's
Apps use it. Decorative: the app's name is always written beside it.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerAppPicture>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** No picture yet: its mark on an empty frame. */
export const WithoutPicture: Story = { args: { app: named('Shelfnote Alerts') } }
