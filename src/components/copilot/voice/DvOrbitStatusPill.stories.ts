import type { Meta, StoryObj } from '@storybook/vue3'
import DvOrbitStatusPill from './DvOrbitStatusPill.vue'
import { surfaceFrame } from '@/stories/decorators'
// Global orbit keyframes (dv-orbit-pulse-dot, dv-orbit-bar) — imported by
// src/main.ts in the app; pulled in here for the Storybook preview bundle.
import '@/styles/dv-orbit.css'

const meta = {
  title: 'Product/Da Vinci/Voice/DvOrbitStatusPill',
  component: DvOrbitStatusPill,
  tags: ['autodocs'],
  // The pill sits on the voice surface (the drawer's surface colour); its soft fills are drawn for that, not the canvas.
  decorators: [
    () => ({ template: '<div class="d-flex justify-center pa-6"><story /></div>' }),
    surfaceFrame(),
  ],
  args: {
    state: 'ready',
  },
  argTypes: {
    state: {
      control: 'select',
      options: ['ready', 'listening', 'thinking', 'error', 'paused', 'responding', 'added'],
      description: 'Orbit state — responding/added render no pill (those states use strips instead)',
    },
  },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
DvOrbitStatusPill is the status capsule shown under the orb in the Orbit
voice surface: Ready (pulsing gradient dot), Listening (mini waveform), Thinking
(three pulsing dots), Didn't catch that (warn tint), and Mic paused (muted tint).
The \`responding\` and \`added\` states intentionally render nothing — those states
use the ambient/success strips in \`DvOrbitVoiceSurface\` instead.
`,
      },
    },
  },
} satisfies Meta<typeof DvOrbitStatusPill>

export default meta
type Story = StoryObj<typeof meta>

/** Ready — pulsing gradient dot. */
export const Ready: Story = {}

/** Listening — mini 3-bar waveform. */
export const Listening: Story = {
  args: { state: 'listening' },
}

/** Thinking — three staggered pulsing dots. */
export const Thinking: Story = {
  args: { state: 'thinking' },
}

/** Didn't catch that — warn tint. */
export const Error: Story = {
  args: { state: 'error' },
}

/** Mic paused — muted slate tint. */
export const Paused: Story = {
  args: { state: 'paused' },
}
