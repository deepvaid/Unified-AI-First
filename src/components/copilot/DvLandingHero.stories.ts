import type { Meta, StoryObj } from '@storybook/vue3'
import DvLandingHero from './DvLandingHero.vue'
import { todayRows } from '@/davinci/today'
import { constrain } from '@/stories/decorators'

const meta = {
  title: 'Product/Da Vinci/DvLandingHero',
  component: DvLandingHero,
  tags: ['autodocs'],
  argTypes: {
    name: { control: 'text', description: 'First name shown in the greeting' },
    prompt: { control: 'text', description: 'Gradient second line' },
    today: { control: 'object', description: 'What waits in the shop today (`useDaVinciToday`); nothing is drawn for an empty list' },
    suggestions: { control: 'object', description: 'What to ask, as pills (`startSuggestions` in src/davinci/followUps.ts)' },
    orbSize: { control: { type: 'number', min: 56, max: 160 }, description: 'Identity orb size in px' },
  },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
Where a conversation with Da Vinci starts: the orb, the greeting ("Hi Sarah," and its gradient line), what
the shop needs today, and two to four things to ask that fit the page on screen. Used by the text-mode start
(MpDaVinciBot) and the voice-mode ready state (DvOrbitVoiceSurface, without Today); only the host footer differs.
`,
      },
    },
  },
  decorators: [constrain('compact')],
} satisfies Meta<typeof DvLandingHero>

export default meta
type Story = StoryObj<typeof meta>

/** On an orders page, with orders waiting. */
export const Default: Story = {
  args: {
    name: 'Sarah',
    orbSize: 44,
    today: todayRows({ toSend: 168, returns: 8, paymentDue: 5, toAnswer: 9, low: 19 }),
    suggestions: ['Where is my latest order?', 'Refund an order', 'How’s revenue this week?'],
  },
}

/** Nothing waits, or the account has no Commerce: no empty rows. */
export const NothingToday: Story = {
  args: { name: 'Sarah', orbSize: 44, suggestions: ['Run a campaign', 'Show ticket volume over time', 'Show me around'] },
}

/** The voice-mode ready state: the large orb, without Today. */
export const VoiceReady: Story = {
  args: { name: 'Sarah', suggestions: ['Run a campaign', 'How’s revenue this week?', 'Show me around'] },
}
