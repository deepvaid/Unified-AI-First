import type { Meta, StoryObj } from '@storybook/vue3'
import MpHelpMenu from './MpHelpMenu.vue'
import { overlayDocs } from '@/stories/decorators'

const render = () => ({
  components: { MpHelpMenu },
  template: '<div class="d-flex justify-end"><MpHelpMenu /></div>',
})

async function open(canvasElement: HTMLElement) {
  await new Promise(resolve => setTimeout(resolve, 400))
  canvasElement.querySelector<HTMLElement>('[aria-label="Help"]')?.click()
}

const meta = {
  title: 'Molecules/MpHelpMenu',
  component: MpHelpMenu,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
The "?" menu of the app bar, beside the menu under your name, and the one place for help: the help center,
the support chat, raising a ticket, your support tickets, system status, the roadmap, what's new and the
keyboard shortcuts. The rows are the same in every account, whatever products it has. It replaces the chat
bubble over the page and the help links that sat in the user menu.

Attrs fall through to the button, so the app bar passes \`class="appbar-action-btn"\`.

**Use when:** building the app bar.

**Don't use when:** a page explains itself: put that sentence on the page.

### Usage
\`\`\`html
<MpHelpMenu class="appbar-action-btn" />
\`\`\`

### 🟢 Do's
- **Do** add a new way to get help here, and nowhere else.

### 🔴 Don'ts
- **Don't** float a chat button over the page beside it.

### A11y
- **Provides:** the button is named "Help"; the panel is a named \`role="dialog"\`; a link that opens a new
  tab says so to a screen reader.
- **Consumer must:** nothing at baseline.
- **Gaps:** arrow keys do not move between rows; Tab does.
        `,
      },
    },
  },
} satisfies Meta<typeof MpHelpMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = { render }

export const Open: Story = {
  render,
  parameters: overlayDocs('600px'),
  play: async ({ canvasElement }) => open(canvasElement),
}

/** The shortcuts that work on every page. */
export const KeyboardShortcuts: Story = {
  render,
  parameters: overlayDocs('480px'),
  play: async ({ canvasElement }) => {
    await open(canvasElement)
    await new Promise(resolve => setTimeout(resolve, 300))
    // The menu is teleported out of the canvas.
    const rows = [...document.querySelectorAll<HTMLElement>('.help-card button')]
    rows.find((row) => row.textContent?.includes('Keyboard shortcuts'))?.click()
  },
}
