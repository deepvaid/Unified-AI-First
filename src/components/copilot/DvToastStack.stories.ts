import type { Meta, StoryObj } from '@storybook/vue3'
import DvToastStack from './DvToastStack.vue'
import { useDaVinciToasts, type DaVinciToastInput } from '@/composables/useDaVinciToasts'
import { overlayDocs } from '@/stories/decorators'

const meta = {
  title: 'Product/Da Vinci/DvToastStack',
  component: DvToastStack,
  tags: ['autodocs'],
  parameters: {
    // The stack teleports to <body> and positions fixed at the bottom of the
    // viewport, so the story is the whole frame (a padded canvas frames only the
    // button and leaves the toasts outside it), and docs examples render in
    // isolated iframes so each story shows its own queue (the toast state is a
    // module singleton).
    canvas: 'full',
    docs: {
      ...overlayDocs('260px').docs,
      description: {
        component: `
### Overview
\`DvToastStack\` is the Da Vinci copilot's own toast layer — a bottom-center dark pill,
deliberately distinct from the app's bottom-right \`MpToastStack\` card. It renders the queue from
\`useDaVinciToasts()\` and is mounted by the copilot surfaces (\`MpDaVinciBot\`,
\`DaVinciExperience\`), never by feature code.

**Use when:** confirming a Da Vinci action from inside a copilot surface.

**Don't use when:** the message is about the app rather than the assistant — use \`useToast()\`
and the app's \`MpToastStack\` instead.

### API
\`DvToastStack\` takes **no props, emits, or slots** — there is nothing to configure on the host,
which is why the Controls panel is empty. Its public API is the \`useDaVinciToasts()\` composable
and the \`DaVinciToastInput\` / \`DaVinciToast\` types in \`src/composables/useDaVinciToasts.ts\`,
documented inline there.

### A11y
- **Provides:** a persistent \`aria-live="polite"\` container (the region must exist before a toast is
  inserted, or screen readers may not announce it) with \`role="status"\` toasts — \`role="alert"\` for the
  error tone, as \`MpToastStack\` does; the
  auto-dismiss timer pauses on hover and focus and resumes on leave/blur, so a keyboard user
  tabbing to the action button is never cut off (WCAG 2.2.1).
- **Consumer must:** keep \`title\` meaningful on its own and give \`action\` a verb label.
        

### Controls
This component takes **no props** — the Controls panel is empty by design. Its queue
comes from the \`useDaVinciToasts()\` composable (\`toasts\`, \`triggerAction\`, \`pause\`,
\`resume\`). For the platform-wide toast layer use \`MpToastStack\` instead.
`,
      },
    },
  },
  render: () => ({ components: { DvToastStack }, template: '<DvToastStack />' }),
} satisfies Meta<typeof DvToastStack>

export default meta
type Story = StoryObj<typeof meta>

// Stories drive the useDaVinciToasts() singleton from setup(): the queue is
// reset, then seeded with long-lived toasts so the story stays stable. The
// "Push transient toast" button demos the real enter/auto-dismiss/leave cycle.
function makeToastStory(seeds: DaVinciToastInput[]): Story {
  return {
    render: () => ({
      components: { DvToastStack },
      setup() {
        const { toasts, pushToast } = useDaVinciToasts()
        toasts.value = [] // reset the singleton between stories
        seeds.forEach((seed) => pushToast({ durationMs: 3_600_000, ...seed }))
        function pushTransient() {
          pushToast({
            title: 'Widget added',
            sub: 'Revenue by Channel → Overview',
            action: 'View',
          })
        }
        return { pushTransient }
      },
      template: `
        <div class="pa-6">
          <v-btn color="primary" variant="tonal" class="text-none" @click="pushTransient">
            Push transient toast (4.2s)
          </v-btn>
          <DvToastStack />
        </div>
      `,
    }),
  }
}

/** One confirmation toast with a sub line and an action link. */
export const SingleToast: Story = makeToastStory([
  {
    title: 'Widget added to Overview',
    sub: 'Open Rate Trend · line chart',
    action: 'Undo',
  },
])

/** One toast per tone — success (the default), info, warning and error each get their own icon and paired colour. */
export const Tones: Story = makeToastStory([
  { title: 'Segment "VIP Customers" created', sub: 'It refreshes daily.', action: 'Open segments' },
  { tone: 'info', title: '"VIP Customers" is already in your segments', sub: 'I didn’t add a second copy.' },
  { tone: 'warning', title: 'Microphone blocked', sub: 'Allow microphone access in your browser settings' },
  { tone: 'error', title: 'Couldn’t add the widget', sub: 'Try again from the dashboard’s Add widget menu.' },
])

/** Three queued toasts stacking bottom-up, mixing plain and action toasts. */
export const QueuedToasts: Story = makeToastStory([
  { title: 'Draft updated', sub: 'Da Vinci re-rendered with your changes' },
  { title: 'Widget added to Overview', sub: 'Revenue by Channel · bar chart', action: 'View' },
  { title: 'Conversation saved' },
])
