import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import AccessHistory from './AccessHistory.vue'

const meta = {
  title: 'Product/Partners/AccessHistory',
  component: AccessHistory,
  tags: ['autodocs'],
  decorators: [constrain('dialog')],
  args: {
    reader: 'merchant',
    events: [
      { date: '2026-12-29', step: 'asked' },
      { date: '2026-11-04', step: 'declined', by: 'Sarah Connor', note: 'We work with another agency at the moment.' },
      { date: '2026-11-02', step: 'asked' },
    ],
  },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
What happened between one partner and one merchant's account, newest first. The two sides read the same steps in words of
their own, and only the merchant reads who of its people it was.
`,
      },
    },
  },
} satisfies Meta<typeof AccessHistory>

export default meta
type Story = StoryObj<typeof meta>

/** As the merchant reads it. */
export const Default: Story = {}

/** The same as the partner reads it: without the name. */
export const AsThePartner: Story = { args: { reader: 'partner' } }
