import type { Meta, StoryObj } from '@storybook/vue3'
import LandingThumb from './LandingThumb.vue'
import { getLandingTemplate } from '@/stores/useLandingPages'
import { constrain } from '@/stories/decorators'

const light = getLandingTemplate('boutique-storefront')!
const dark = getLandingTemplate('midnight-mode')!

const meta = {
  title: 'Product/Marketing/LandingThumb',
  component: LandingThumb,
  tags: ['autodocs'],
  parameters: {
    docs: { description: { component: 'The top of a landing page drawn small from its own blocks and style: on its card in the template gallery, and small (`sm`) beside its name in the list. It is a picture, hidden from assistive tech: write the page’s name beside it.' } },
  },
  args: { blocks: light.blocks(), pageStyle: light.style },
  decorators: [constrain('narrow')],
} satisfies Meta<typeof LandingThumb>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A page on a dark background takes light words. */
export const DarkPage: Story = { args: { blocks: dark.blocks(), pageStyle: dark.style } }

/** Beside a name in a table. */
export const Small: Story = { args: { size: 'sm' } }
