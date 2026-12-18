import type { Meta, StoryObj } from '@storybook/vue3'
import MpHeader from './MpHeader.vue'
import { appShell } from '@/stories/decorators'
import { liquidskyDocs } from '@/stories/storyTemplate'

/** A bar in its own layout: `v-app-bar` needs one, and it keeps the bar out of the root `v-app` layout. */
const frame = (bar: string) => `
  <v-layout style="height: calc(var(--mp-layout-appbarHeight) + var(--mp-space-64));">
    ${bar}
    <v-main class="bg-background" />
  </v-layout>
`

const START = `<template #start><v-btn variant="text" prepend-icon="search" class="text-none">Search goes here</v-btn></template>`
// Stand-ins at the control height, as the bar's own parts are: a small icon button is 40px.
const ACTIONS = `
  <template #actions>
    <v-btn icon size="small" variant="text" aria-label="Create"><v-icon>plus</v-icon></v-btn>
    <v-btn icon size="small" variant="text" aria-label="Settings"><v-icon>settings</v-icon></v-btn>
  </template>
`
const END = `<template #end><v-btn icon size="small" variant="tonal" aria-label="Open user menu"><v-icon>user</v-icon></v-btn></template>`

const meta = {
  title: 'Patterns/App Shell/MpHeader',
  component: MpHeader,
  tags: ['autodocs', 'liquidsky'],
  decorators: [appShell],
  parameters: {
    canvas: 'full',
    docs: {
      description: {
        component: liquidskyDocs('patterns-app-shell-mpheader') + `
### Overview
The app bar as a frame. \`MpHeader\` owns the bar: its height (\`layout.appbarHeight\`), its insets,
the space between its parts and the rule that sets the last part apart. It draws no part itself.
An app fills three places:

- \`#start\`: the leading part, which takes the spare width. In this app, the search (\`MpSearchBar\`).
- \`#actions\`: the utilities, at the end: quick create, \`MpNotificationsMenu\`, Settings.
- \`#end\`: the last part, after a rule: the user menu (\`MpUserDropdown\`).

\`AppBar\` (the next page) is this app's composition of it. The stories here use plain buttons as
stand-ins so the frame is what you see.

**Use when:** building the top bar of an app. One per app frame.

**Don't use when:** a page needs a title and actions (use \`MpPageHeader\`), or a table needs a
toolbar (use \`MpDataTableToolbar\`).

### Usage
\`\`\`html
<MpHeader>
  <template #start><MpSearchBar v-model="query" :items="results" ariaLabel="Search" /></template>
  <template #actions><MpNotificationsMenu class="appbar-action-btn" /></template>
  <template #end><MpUserDropdown /></template>
</MpHeader>
\`\`\`

### 🟢 Do's
- **Do** put the bar inside the app's layout (\`v-app\` or \`v-layout\`), above the content.
- **Do** keep \`#actions\` to icon buttons at the control height.

### 🔴 Don'ts
- **Don't** set a height, padding or background on the bar: the frame and the shell skins own them.
- **Don't** put page-level actions in it. They belong to the page.

### A11y
- **Provides:** the \`header\` landmark; the rule before \`#end\` is hidden from assistive technology.
- **Consumer must:** name every icon button it puts in the bar.
- **Gaps:** none found at baseline.
        `,
      },
    },
  },
  argTypes: {
    start: { control: false, description: 'Slot — the leading part, which takes the spare width.', table: { category: 'slots' } },
    actions: { control: false, description: 'Slot — the utilities, at the end.', table: { category: 'slots' } },
    end: { control: false, description: 'Slot — the last part, set apart by a rule.', table: { category: 'slots' } },
    default: { control: false, description: 'Slot — overlays the bar owns, such as a full-screen search.', table: { category: 'slots' } },
  },
} satisfies Meta<typeof MpHeader>

export default meta
type Story = StoryObj<typeof meta>

/** All three places filled with stand-ins: a leading part, two utilities, and the last part after its rule. */
export const Default: Story = {
  render: () => ({
    components: { MpHeader },
    template: frame(`<MpHeader>${START}${ACTIONS}${END}</MpHeader>`),
  }),
}

/** The frame with fewer parts. The rule shows only when \`#end\` is filled; an empty place takes no room. */
export const Places: Story = {
  render: () => ({
    components: { MpHeader },
    template: `
      <div class="d-flex flex-column ga-6">
        <div>
          <div class="text-caption text-medium-emphasis mb-2 px-4">#start only</div>
          ${frame(`<MpHeader>${START}</MpHeader>`)}
        </div>
        <div>
          <div class="text-caption text-medium-emphasis mb-2 px-4">#start and #actions</div>
          ${frame(`<MpHeader>${START}${ACTIONS}</MpHeader>`)}
        </div>
        <div>
          <div class="text-caption text-medium-emphasis mb-2 px-4">#actions and #end, no leading part</div>
          ${frame(`<MpHeader>${ACTIONS}${END}</MpHeader>`)}
        </div>
      </div>
    `,
  }),
}
