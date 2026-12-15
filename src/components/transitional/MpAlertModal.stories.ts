import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import MpAlertModal from './MpAlertModal.vue'
import { overlayDocs } from '@/stories/decorators'
import { liquidskyDocs, transitionalDocs } from '@/stories/storyTemplate'

const UPGRADE = {
  title: 'Upgrade required',
  subtitle: 'This feature is not available on your current plan.',
  description: 'Upgrade your plan to unlock this feature and get access to advanced capabilities.',
  confirmLabel: 'Upgrade now',
}

/** The notice open, with a line of page behind it so its place in the window shows. */
function shown(args: Record<string, unknown>) {
  return () => ({
    components: { MpAlertModal },
    setup: () => ({ args, open: ref(true) }),
    template: `
      <div>
        <p class="text-body-2 text-medium-emphasis mb-4">The page behind the notice.</p>
        <v-btn variant="outlined" @click="open = true">Show the notice</v-btn>
        <MpAlertModal v-model="open" v-bind="args" />
      </div>
    `,
  })
}

const meta = {
  title: 'Transitional/MpAlertModal',
  component: MpAlertModal,
  tags: ['autodocs', 'liquidsky', 'transitional'],
  parameters: {
    docs: {
      description: {
        component: transitionalDocs('Future Maropost says these things with `MpAlert` in the page, `MpBanner` across it, or `MpConfirmDialog` when a decision cannot wait.')
          + liquidskyDocs('transitional-mpalertmodal') + `
### Overview
A notice that asks for one decision. It has an icon in the tone's colour, a title, a line under
it, a sentence or two, and a call to action beside Dismiss. It is the dialog card (\`MpDialog\`)
at its small size, placed in a corner of the window with the page still usable behind it, or in
the centre over a scrim.

**Use when:** re-skinning a notice of the current app that already works this way, such as
"Upgrade required".

**Don't use when:** designing for future Maropost. A message about the page is \`MpAlert\`; one
about the whole app is \`MpBanner\`; a passing confirmation is a toast (\`useToast\`); a decision
that must be made now is \`MpConfirmDialog\`.

### Usage
\`\`\`html
<MpAlertModal
  v-model="open"
  tone="error"
  title="Upgrade required"
  subtitle="This feature is not available on your current plan."
  description="Upgrade your plan to unlock this feature."
  confirm-label="Upgrade now"
  @confirm="goToPlans"
/>
\`\`\`

### 🟢 Do's
- **Do** keep it to one call to action, named with a verb.
- **Do** put it in the centre, with its scrim, only when the page cannot be used until it is answered.

### 🔴 Don'ts
- **Don't** show two at once, or one over a dialog.
- **Don't** use it for something that has already happened. That is a toast.

### A11y
- **Provides:** a dialog named by its title and described by its message; \`alertdialog\` for the
  warning and error tones; the tone is carried by the icon's shape and the words, not by colour
  alone; with a scrim, focus moves in, stays in and returns to what opened it.
- **Consumer must:** with no scrim, focus is not held in the notice, so do not rely on it being read
  before the page is used; keep the title meaningful on its own.
- **Gaps:** with no scrim, Escape does not close it. Its buttons do.
        `,
      },
    },
  },
  argTypes: {
    title: { control: 'text' },
    subtitle: { control: 'text', description: 'A line under the title.' },
    description: { control: 'text', description: 'The message. The default slot replaces it.' },
    tone: { control: 'inline-radio', options: ['info', 'success', 'warning', 'error'], description: 'Feedback tone: the icon and its colour.' },
    icon: { control: 'text', description: "Lucide icon; the tone's own by default, `false` for none." },
    position: { control: 'select', options: ['center', 'top-start', 'top-end', 'bottom-start', 'bottom-end'], description: 'Where it sits in the window.' },
    scrim: { control: 'boolean', description: 'A scrim behind it. By default only in the centre; off, the page stays usable.' },
    size: { control: 'inline-radio', options: ['sm', 'md'], description: 'Width: sm 440, md 640 (`component.dialog.width.*`).' },
    confirmLabel: { control: 'text', description: 'The call to action. Without it there is only the dismiss button.' },
    cancelLabel: { control: 'text', description: 'The dismiss button. Empty leaves only the close button.' },
    confirm: { control: false, description: 'Event — the call to action was chosen.', table: { category: 'events' } },
    cancel: { control: false, description: 'Event — it was dismissed with its button.', table: { category: 'events' } },
  },
} satisfies Meta<typeof MpAlertModal>

export default meta
type Story = StoryObj<typeof meta>

/** In the bottom corner, where it sits by default, with the page usable behind it. */
export const Default: Story = {
  render: shown({ ...UPGRADE, tone: 'error' }),
  parameters: overlayDocs('420px'),
  args: {} as never,
}

/** The four tones. Each has its own icon; the error tone also colours the call to action. */
export const Variants: Story = {
  render: () => ({
    components: { MpAlertModal },
    setup: () => ({
      open: ref<string | null>('warning'),
      tones: [
        { tone: 'info', title: 'New in this release', subtitle: 'Saved views are now shared with your team.', description: 'Open any list and choose a view to see what your team has saved.', confirmLabel: 'Show me' },
        { tone: 'success', title: 'Import finished', subtitle: '1,240 contacts were added.', description: 'Twelve rows were skipped because the email address was missing.', confirmLabel: 'View contacts' },
        { tone: 'warning', title: 'Warning', subtitle: 'Please review before continuing.', description: 'This action may affect other users. Make sure you have the right permissions.', confirmLabel: 'Continue' },
        { tone: 'error', title: 'Upgrade required', subtitle: 'This feature is not available on your current plan.', description: 'Upgrade your plan to unlock this feature.', confirmLabel: 'Upgrade now' },
      ],
    }),
    template: `
      <div class="d-flex flex-wrap ga-2">
        <div class="w-100 text-caption text-medium-emphasis">One opens at a time: click each button to open it.</div>
        <v-btn v-for="entry in tones" :key="entry.tone" variant="outlined" @click="open = entry.tone">tone="{{ entry.tone }}"</v-btn>
        <MpAlertModal
          v-for="entry in tones"
          :key="entry.tone"
          v-bind="entry"
          position="center"
          :model-value="open === entry.tone"
          @update:model-value="(value) => { if (!value) open = null }"
        />
      </div>
    `,
  }),
  parameters: overlayDocs('480px'),
  args: {} as never,
}

/** The two widths, in the centre over the scrim. `md` is for a message that needs more room. */
export const Sizes: Story = {
  render: () => ({
    components: { MpAlertModal },
    setup: () => ({ open: ref<string | null>('md'), args: UPGRADE }),
    template: `
      <div class="d-flex flex-wrap ga-2">
        <div class="w-100 text-caption text-medium-emphasis">One opens at a time: click each button to open it.</div>
        <v-btn variant="outlined" @click="open = 'sm'">size="sm"</v-btn>
        <v-btn variant="outlined" @click="open = 'md'">size="md"</v-btn>
        <MpAlertModal v-for="size in ['sm', 'md']" :key="size" v-bind="args" tone="error" position="center" :size="size"
          :model-value="open === size" @update:model-value="(value) => { if (!value) open = null }" />
      </div>
    `,
  }),
  parameters: overlayDocs('480px'),
  args: {} as never,
}

/** What it can leave out: a notice to dismiss with no call to action, and one with only the close button. */
export const States: Story = {
  render: () => ({
    components: { MpAlertModal },
    setup: () => ({ open: ref<string | null>('dismiss') }),
    template: `
      <div class="d-flex flex-wrap ga-2">
        <div class="w-100 text-caption text-medium-emphasis">One opens at a time: click each button to open it.</div>
        <v-btn variant="outlined" @click="open = 'dismiss'">Dismiss only</v-btn>
        <v-btn variant="outlined" @click="open = 'info'">Close button only</v-btn>
        <MpAlertModal
          :model-value="open === 'dismiss'" position="center" tone="info"
          title="Scheduled maintenance" subtitle="Sunday, 02:00 to 04:00 UTC"
          description="Sending pauses during the window. Campaigns scheduled inside it go out when it ends."
          @update:model-value="(value) => { if (!value) open = null }"
        />
        <MpAlertModal
          :model-value="open === 'info'" position="center" tone="success" cancel-label=""
          title="You are all set" description="Your sending domain is verified."
          @update:model-value="(value) => { if (!value) open = null }"
        />
      </div>
    `,
  }),
  parameters: overlayDocs('480px'),
  args: {} as never,
}

/** In the top corner at the end. The four corners and the centre are \`position\`. */
export const PositionTopEnd: Story = {
  render: shown({ ...UPGRADE, tone: 'error', position: 'top-end' }),
  parameters: overlayDocs('420px'),
  args: {} as never,
}

/** In the centre over the scrim, for a notice the page cannot be used without answering. */
export const Centered: Story = {
  render: shown({ title: 'Warning', subtitle: 'Please review before continuing.', description: 'This action may affect other users. Make sure you have the right permissions.', confirmLabel: 'Continue', tone: 'warning', position: 'center' }),
  parameters: overlayDocs('480px'),
  args: {} as never,
}
