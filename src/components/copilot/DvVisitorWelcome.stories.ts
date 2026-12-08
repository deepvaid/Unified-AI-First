import type { Meta, StoryObj } from '@storybook/vue3'
import { expect, userEvent, within } from 'storybook/test'
import { constrain } from '@/stories/decorators'
import DvVisitorWelcome from './DvVisitorWelcome.vue'

const meta = {
  title: 'Product/Da Vinci/DvVisitorWelcome',
  component: DvVisitorWelcome,
  tags: ['autodocs'],
  decorators: [constrain('dialog')],
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The first screen of the shared link: a glass card over the orb on the Da Vinci page (\`DaVinciExperience\`),
shown once per tab. It asks what to call the visitor, which is optional, and how they want to start:

- **Talk to Da Vinci** (recommended, the accent border): Da Vinci greets them by name, or as "there".
- **Open Maropost**: straight to the dashboard and the full application.

A personal \`?name=\` link fills the name in (\`initialName\`); it can still be changed or emptied. An empty
field is a guest. Something typed that is not a name (see \`src/visitor/visitorName.ts\`) is explained under
the field, and either card sends the visitor back to it. Enter talks to Da Vinci. Esc clears the field.

Both events are sent from inside the click, so the page can start the spoken greeting on the back of it.
`,
      },
    },
  },
} satisfies Meta<typeof DvVisitorWelcome>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A personal link (?name=Sarah): the name is filled in, and the recommended card has the focus. */
export const NameFromLink: Story = {
  args: { initialName: 'Sarah' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByLabelText('What should we call you?')).toHaveValue('Sarah')
    await expect(canvas.getByRole('button', { name: /Talk to Da Vinci/ })).toHaveFocus()
  },
}

/** Something that is not a name: the reason is under the field, and a card sends the visitor back to it. */
export const NotAName: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const field = canvas.getByLabelText('What should we call you?')
    await userEvent.type(field, '<img src=x onerror=alert(1)>')
    await expect(canvas.getByText('Use letters, spaces, hyphens, apostrophes and periods only.')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: /Open Maropost/ }))
    await expect(field).toHaveFocus()
  },
}
