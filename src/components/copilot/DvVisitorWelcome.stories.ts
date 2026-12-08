import type { Meta, StoryObj } from '@storybook/vue3'
import { expect, userEvent, within } from 'storybook/test'
import { constrain } from '@/stories/decorators'
import DvVisitorWelcome from './DvVisitorWelcome.vue'

const meta = {
  title: 'Product/Da Vinci/DvVisitorWelcome',
  component: DvVisitorWelcome,
  tags: ['autodocs'],
  decorators: [constrain('section')],
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The one question a first-time visitor is asked before Da Vinci greets them: what to call them. A glass
card over the orb on the Da Vinci page (\`DaVinciExperience\`), shown once; the name is then kept in the
browser by \`useUserProfile\`.

- **Continue** stays off until the name passes the check in \`src/visitor/visitorName.ts\` (1 to 30
  characters; letters of any script, spaces, hyphens, apostrophes and periods). What is wrong is said
  under the field as it is typed.
- **Skip for now** carries on as a guest: "Hi there", and "Guest" on the profile.
- Enter submits. Esc clears the field.

Both events are sent from inside the click, so the page can start the spoken greeting on the back of it.
`,
      },
    },
  },
} satisfies Meta<typeof DvVisitorWelcome>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A name that is fine: Continue is on. */
export const NameTyped: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.type(canvas.getByLabelText('What should we call you?'), 'Sarah')
    await expect(canvas.getByRole('button', { name: 'Continue' })).toBeEnabled()
  },
}

/** Something that is not a name: the reason is under the field, and Continue stays off. */
export const NotAName: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.type(canvas.getByLabelText('What should we call you?'), '<img src=x onerror=alert(1)>')
    await expect(canvas.getByText('Use letters, spaces, hyphens, apostrophes and periods only.')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Continue' })).toBeDisabled()
  },
}
