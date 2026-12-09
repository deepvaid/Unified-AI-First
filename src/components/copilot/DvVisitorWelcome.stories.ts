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
shown once per tab. A two-tone headline, one large field that asks what to call the visitor, and the
two ways in, which are not drawn as equals:

- **Talk to Da Vinci** (recommended): the solid accent card (\`MpOptionCard emphasis="prominent"\`).
  Da Vinci greets them by name.
- **Open Maropost**: the quiet card. Straight to the dashboard and the full application.

The line under the field says the greeting back as the name is typed: "Da Vinci greets you by name."
becomes "Da Vinci will say “Hi Sarah”." once the field holds a name.

The name is needed for either way in, so every visitor is greeted by it. Both cards stay clickable: with
the field empty, or holding something that is not a name (see \`src/visitor/visitorName.ts\`), a card
keeps the visitor here, says why under the field and puts the cursor in it. A card that is switched off
could not say why. A personal \`?name=\` link fills the name in (\`initialName\`); it can still be changed.
Enter talks to Da Vinci, and the screen says so to someone at a keyboard. Esc clears the field.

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
    await expect(canvas.getByLabelText(/What should we call you/)).toHaveValue('Sarah')
    await expect(canvas.getByText('Da Vinci will say “Hi Sarah”.')).toBeVisible()
    await expect(canvas.getByRole('button', { name: /Talk to Da Vinci/ })).toHaveFocus()
  },
}

/** No name yet: either card keeps the visitor here, says why under the field and puts the cursor in it. */
export const NameMissing: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /Talk to Da Vinci/ }))
    await expect(canvas.getByText('Tell us what to call you first.')).toBeVisible()
    await expect(canvas.getByLabelText(/What should we call you/)).toHaveFocus()
  },
}

/** Something that is not a name: the reason is under the field, and a card sends the visitor back to it. */
export const NotAName: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const field = canvas.getByLabelText(/What should we call you/)
    await userEvent.type(field, '<img src=x onerror=alert(1)>')
    await expect(canvas.getByText('Use letters, spaces, hyphens, apostrophes and periods only.')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: /Open Maropost/ }))
    await expect(field).toHaveFocus()
  },
}
