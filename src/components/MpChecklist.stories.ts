import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import MpChecklist, { type ChecklistGroup } from './MpChecklist.vue'
import { constrain } from '@/stories/decorators'
import { liquidskyDocs } from '@/stories/storyTemplate'

const GROUPS: ChecklistGroup[] = [
  {
    id: 'email',
    title: 'Make your email deliverable',
    description: 'Two quick technical steps so your campaigns land in inboxes, not spam folders.',
    tasks: [
      { id: 'domain', title: 'Authenticate your sending domain', state: 'done', icon: 'shield-check', description: 'Add three DNS records so inboxes trust mail sent from your domain.', note: 'Authenticated mail is far less likely to be marked as spam.' },
      { id: 'tracking', title: 'Turn on link tracking', state: 'done', icon: 'mouse-pointer-click', description: 'Point a tracking subdomain at Maropost.', note: 'Clicks are how campaigns are measured.' },
    ],
  },
  {
    id: 'store',
    title: 'Open your store',
    description: 'Everything a customer needs to find you, browse, and pay.',
    tasks: [
      { id: 'location', title: 'Set your inventory location', state: 'done', icon: 'map-pin', description: 'Say where your stock is kept.', note: 'Stock levels and shipping rates start from here.' },
      { id: 'product', title: 'Add your first product', state: 'todo', meta: '≈ 10 min', icon: 'package', description: 'Create a product with a name, a price and a picture.', note: 'A store needs one product before it can take an order.' },
      { id: 'branding', title: 'Name your store and upload a logo', state: 'todo', meta: '≈ 5 min', icon: 'palette', description: 'Give the store its name, logo and colours.', note: 'Shoppers see these on every page and every email.' },
      { id: 'shipping', title: 'Set shipping zones and rates', state: 'skipped', icon: 'truck', description: 'Say where you deliver and what it costs.', note: 'Checkout cannot offer delivery without a rate.' },
    ],
  },
]

const meta = {
  title: 'Molecules/MpChecklist',
  component: MpChecklist,
  tags: ['autodocs', 'liquidsky'],
  decorators: [constrain('wide')],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('molecules-mpchecklist') + `
### Overview
A checklist of tasks in groups. Each group has a heading, a line about it and its own count (2/4),
above one card of rows. A row says whether the task is done, to do or skipped, and opens to say
what to do and why. One task is open at a time.

The component shows the list. The page owns the data and what the buttons in an open task do.

**Use when:** people work through a known set of tasks over several visits (account setup, a
launch checklist).

**Don't use when:** the steps must be done in order in one sitting (use \`MpWizardShell\`), or the
rows are records, not tasks (use \`MpListRow\` or a table).

### Usage
\`\`\`html
<MpProgressCard :done="6" :total="16" />
<MpChecklist v-model:expanded="openTask" :groups="groups">
  <template #actions="{ task }">
    <v-btn color="primary" variant="flat" size="small" :to="routeOf(task)">Open</v-btn>
    <v-btn v-if="task.state !== 'done'" variant="text" size="small" @click="markDone(task)">Mark as done</v-btn>
  </template>
</MpChecklist>
\`\`\`

### 🟢 Do's
- **Do** open the next task to do when the page loads (\`v-model:expanded\`).
- **Do** give a to-do task a short \`meta\`, such as the time it takes.
- **Do** call \`focusTask(id)\` on the component after a button in an open task closes it.

### 🔴 Don'ts
- **Don't** put the page title or the progress card inside it: \`MpPageHeader\` and \`MpProgressCard\` sit above.
- **Don't** open more than one task. The list is for scanning.

### A11y
- **Provides:** each row is a button with \`aria-expanded\`, named with the task and its state
  ("Add your first product — to do"), so the state is not carried by the icon alone; group titles
  are real headings (\`headingLevel\`); a finished group's mark has a text name; the pop of a check
  is off under reduced motion.
- **Consumer must:** set \`headingLevel\` to follow the page's heading above, and keep focus on the
  list after acting on a task (\`focusTask\`).
- **Gaps:** none found at baseline.
        `,
      },
    },
  },
  argTypes: {
    groups: { control: 'object', description: 'The groups, each `{ id, title, description?, tasks }`. A task is `{ id, title, state, meta?, icon?, description?, note? }`.' },
    expanded: { control: 'text', description: '`v-model:expanded`: the id of the open task, or null.' },
    headingLevel: { control: 'inline-radio', options: [2, 3, 4], description: 'Heading level of the group titles.' },
    actions: { control: false, description: 'Slot — the buttons of an open task. Receives `{ task }`.', table: { category: 'slots' } },
  },
} satisfies Meta<typeof MpChecklist>

export default meta
type Story = StoryObj<typeof meta>

/** Two groups, every task closed: one finished group and one part way. This is the checklist on its own, with no page title or progress card. */
export const Default: Story = {
  args: { groups: GROUPS },
}

/** The three task states in one group: done (green check, muted title), to do (empty circle, a note of the time) and skipped (muted minus). */
export const States: Story = {
  args: {
    groups: [{
      id: 'states',
      title: 'Task states',
      description: 'A row says where its task stands before it is opened.',
      tasks: [
        { id: 'a', title: 'Done', state: 'done' },
        { id: 'b', title: 'To do, with a note of the time', state: 'todo', meta: '≈ 10 min' },
        { id: 'c', title: 'To do, no note', state: 'todo' },
        { id: 'd', title: 'Skipped', state: 'skipped' },
      ],
    }],
  },
}

/** A task open: what to do, why it matters, and the page's own buttons in the `#actions` slot. */
export const TaskOpen: Story = {
  render: (args) => ({
    components: { MpChecklist },
    setup: () => ({ args, open: ref<string | null>('product') }),
    template: `
      <MpChecklist v-bind="args" v-model:expanded="open">
        <template #actions="{ task }">
          <v-btn color="primary" variant="flat" size="small">Add a product</v-btn>
          <v-btn v-if="task.state !== 'done'" variant="text" size="small" class="text-medium-emphasis">Mark as done</v-btn>
          <v-btn v-if="task.state === 'todo'" variant="text" size="small" class="text-medium-emphasis">Skip for now</v-btn>
        </template>
      </MpChecklist>
    `,
  }),
  args: { groups: GROUPS },
}
