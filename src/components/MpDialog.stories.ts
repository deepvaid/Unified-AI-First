import { ref, watch } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import MpDialog from './MpDialog.vue'
import MpListRow from './MpListRow.vue'
import MpConfirmDialog from './MpConfirmDialog.vue'
import MpFormGrid from './MpFormGrid.vue'
import MpFormSection from './MpFormSection.vue'
import MpFormField from './MpFormField.vue'
import { liquidskyDocs } from '@/stories/storyTemplate'
import { overlayDocs } from '@/stories/decorators'

const meta = {
  title: 'Molecules/MpDialog',
  component: MpDialog,
  tags: ['autodocs', 'liquidsky'],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('molecules-mpdialog') + `
### Overview
\`MpDialog\` is the one modal shell. Before it, eight components built dialogs from a raw
\`v-dialog\` + \`v-card-title/text/actions\` with five different header/body/footer rhythms
(\`pa-1\` · \`pt-4 px-5\` + \`px-3 py-2\` + \`px-4 pb-4\` · \`pa-5 pa-5 pa-4\` · \`16×20\` + \`20\` +
\`12×16\`) — CLAUDE.md already said "never raw \`v-dialog\`", but there was nothing to compose,
so every new dialog re-decided its own insets.

It is the dialog analogue of \`MpDrawerWrapper\` and shares its geometry tokens
(\`component.dialog.*\`), so a modal and a drawer cannot drift apart.

**Use when:** a confirm prompt, a picker, or a short form that must sit centred over the page.

**Don't use when:** the surface is a create/edit form with more than a couple of fields —
use \`MpDrawerWrapper\`. For a plain destructive confirm, use \`MpConfirmDialog\`, which is a
thin wrapper over this.

### Usage
\`\`\`html
<MpDialog v-model="open" size="sm" title="Move to folder" :subtitle="itemName">
  <!-- body children are spaced on component.dialog.gap -->
  <v-text-field label="Name" />
  <template #footer>
    <v-btn variant="text" class="text-none" @click="open = false">Cancel</v-btn>
    <v-btn color="primary" variant="flat" class="text-none" @click="save">Save</v-btn>
  </template>
</MpDialog>
\`\`\`

### Geometry
One inset on all three bands — \`component.dialog.padding\` (20) — so the title, the fields and
the footer buttons share one left edge and one right edge. The body is a flex column on
\`component.dialog.gap\` (16), which is what makes a form's field rhythm a property of the
shell rather than of whatever utility each host remembered to add. Below
\`layout.breakpointCompact\` (640) all three bands drop to \`paddingCompact\` (16), matching how
\`MpDrawerWrapper\` collapses.

**The header is a grid, and that is load-bearing (P6-1).** The band is as tall as its lines plus
\`component.dialog.padding\`, so the title has the same 20px above it as beside it: 61px with a
title, 81px with a subtitle. (It had an 88px floor until 2026-12-15, which left 34px above and
below a lone title.) The eyebrow, title and subtitle each own a row, and the lead and the trailing controls
are placed on the *title's* row, so the close button sits on the title's optical centre rather
than the heading block's at any combination of optional lines.

**Scroll affordance (P6-2).** When the body is scrolled, the header casts \`shadow.sm\` down and
the footer casts \`shadow.scrollUp\` up. The dividers are structure and never change; the shadow
is state, and it is the only thing that tells a reader the content continues past the fold.

### 🟢 Do's
- **Do** put actions in \`#footer\`; they right-align on \`component.dialog.footerGap\` in
  secondary-then-primary order. Use \`#footerStart\` for a left-aligned "Back" or "Clear all".
- **Do** use \`eyebrow\` for a mode label ("New dashboard" / "Edit dashboard") and \`#lead\`
  for an avatar — the same two names \`MpPageHeader\` and \`MpListRow\` already use.
- **Do** reach for \`flush\` when the body brings its own frame (a preview stage, a full-bleed
  picker). That is the supported way to opt out of the inset.

### 🔴 Don'ts
- **Don't** add \`pa-*\` utilities or \`mb-*\` margins inside the body. The rhythm is the point of
  the shell; a margin there lands *on top of* the 16px gap and yields 32.
- **Don't** write \`:deep(.mp-dialog__body) { padding: 0 }\` in a host. That is what \`flush\` is.
- **Don't** set a width on the host. The ramp is \`size\`.
- **Don't** reach for \`fullscreen\` for forms — it is for preview surfaces.

### A11y
- **Provides:** \`aria-labelledby\` on the title and \`aria-describedby\` on the body, so a
  screen reader announces the prompt text and not just the heading. Vuetify's overlay
  handles the focus trap and restores focus to the trigger on close. Esc closes unless
  \`persistent\`; with \`guarded\`, Esc and the scrim route through the \`close\` emit so the host
  can confirm before discarding unsaved work.
- **Consumer must:** write a \`title\` that stands on its own, and make the primary footer
  action's label say what will happen ("Delete segment", not "OK").
        `,
      },
    },
  },
  argTypes: {
    modelValue: { control: 'boolean', description: 'v-model — dialog visibility.' },
    size: {
      control: 'inline-radio',
      options: ['sm', 'md', 'lg'],
      description: 'Width ramp — sm 440 · md 640 · lg 880 (`component.dialog.width.*`).',
    },
    tone: {
      control: 'inline-radio',
      options: ['neutral', 'error'],
      description: "Paints the header icon. Matches MpEmptyState's `tone` vocabulary.",
    },
    title: {
      control: 'text',
      description: 'Dialog heading, rendered in the header band. Required — a modal without a title is a modal a user cannot label to themselves.',
    },
    subtitle: {
      control: 'text',
      description: 'Optional supporting line under the title. Keep it to one sentence; longer context belongs in the body.',
    },
    eyebrow: { control: 'text', description: 'Uppercase kicker above the title.' },
    icon: { control: 'text', description: 'Lucide icon name (kebab-case). Ignored when `#lead` is filled.' },
    fullscreen: { control: 'boolean', description: 'Edge-to-edge sheet — preview surfaces, not forms.' },
    persistent: { control: 'boolean', description: 'Scrim and Esc no longer close it.' },
    dismissible: { control: 'boolean', description: 'False for something that has to be done first: no close button, and scrim and Esc do nothing. The host\'s own button is the only way out.' },
    flush: {
      control: 'boolean',
      description: 'Body renders edge-to-edge with no inset and no gap, for a surface that brings its own frame. The supported alternative to a `:deep(.mp-dialog__body)` override.',
    },
    guarded: {
      control: 'boolean',
      description: 'Esc / the close button / the scrim route through the `close` emit instead of closing directly, so the host can confirm before discarding unsaved work. Mirrors `MpDrawerWrapper`.',
    },
    close: { control: false, description: 'Event — emitted instead of closing when `guarded` is set.', table: { category: 'events' } },
    default: { control: false, description: 'Slot — dialog body. Children are spaced on `component.dialog.gap`.', table: { category: 'slots' } },
    lead: { control: false, description: 'Slot — leading element in the header (an avatar or badge). Replaces `icon`.', table: { category: 'slots' } },
    headerActions: { control: false, description: 'Slot — trailing header controls, before the close button.', table: { category: 'slots' } },
    footer: { control: false, description: 'Slot — right-aligned actions, secondary then primary, on `component.dialog.footerGap`.', table: { category: 'slots' } },
    footerStart: { control: false, description: 'Slot — left-aligned footer zone, held away from the primary pair. For a "Back" step or a destructive action.', table: { category: 'slots' } },
  },
} satisfies Meta<typeof MpDialog>

export default meta
type Story = StoryObj<typeof meta>

/**
 * A trigger button plus one dialog, so every story below opens a real overlay rather than a
 * static box. Stories that pass `open: true` show the dialog on load and carry `overlayDocs()`,
 * which gives each its own frame on the docs page.
 */
function launcher(inner: string, label = 'Open dialog', open = false) {
  return {
    components: { MpDialog, MpListRow, MpFormGrid, MpFormSection, MpFormField },
    data: () => ({ open }),
    template: `
      <div>
        <v-btn variant="outlined" class="text-none" @click="open = true">${label}</v-btn>
        ${inner}
      </div>
    `,
  }
}

/** Bound to the Controls panel on the Canvas tab (the docs page frames it, and the Controls table there cannot drive a frame). Switch `modelValue` off and on to close and reopen it. */
export const Default: Story = {
  args: {
    modelValue: true,
    title: 'Rename dashboard',
    subtitle: 'Visible to everyone with access',
  },
  parameters: overlayDocs(),
  render: (args) => ({
    components: { MpDialog },
    setup() {
      const open = ref(args.modelValue ?? false)
      watch(() => args.modelValue, (value) => { open.value = value ?? false })
      return { args, open }
    },
    template: `
      <div>
        <v-btn variant="outlined" class="text-none" @click="open = true">Open dialog</v-btn>
        <MpDialog v-bind="args" v-model="open">
          <v-text-field label="Dashboard name" model-value="Lifecycle Health" />
          <template #footer>
            <v-btn variant="text" class="text-none" @click="open = false">Cancel</v-btn>
            <v-btn color="primary" variant="flat" class="text-none" @click="open = false">Save changes</v-btn>
          </template>
        </MpDialog>
      </div>
    `,
  }),
}

/**
 * The header can be built four ways: title only, title + subtitle, icon + title, and
 * `#lead` + eyebrow + title. Everything below the header is identical — that is the shell
 * doing its job. Open them in turn: the band is the same height in the first three, and the
 * close button stays on the title's centre line in all four.
 */
export const Variants: Story = {
  render: () => ({
    components: { MpDialog },
    data: () => ({ which: '' as string }),
    template: `
      <div class="d-flex ga-2 flex-wrap">
        <div class="w-100 text-caption text-medium-emphasis">One opens at a time: click each button to open it.</div>
        <v-btn variant="outlined" class="text-none" @click="which = 'plain'">Title only</v-btn>
        <v-btn variant="outlined" class="text-none" @click="which = 'sub'">+ subtitle</v-btn>
        <v-btn variant="outlined" class="text-none" @click="which = 'icon'">+ icon</v-btn>
        <v-btn variant="outlined" class="text-none" @click="which = 'lead'">#lead + eyebrow</v-btn>

        <MpDialog :model-value="which === 'plain'" title="Rename dashboard" @update:model-value="which = ''">
          <p class="ma-0">Title only — the minimum header.</p>
        </MpDialog>

        <MpDialog :model-value="which === 'sub'" title="Move to folder" subtitle="Spring Refresh" @update:model-value="which = ''">
          <p class="ma-0">A subtitle carries the record the dialog is acting on.</p>
        </MpDialog>

        <MpDialog :model-value="which === 'icon'" title="Delete this segment?" icon="triangle-alert" tone="error" @update:model-value="which = ''">
          <p class="ma-0">An icon plus the error tone is how a destructive prompt reads.</p>
        </MpDialog>

        <MpDialog :model-value="which === 'lead'" eyebrow="New dashboard" title="Untitled dashboard" @update:model-value="which = ''">
          <template #lead>
            <v-avatar size="44" variant="tonal" color="primary"><v-icon>layout-dashboard</v-icon></v-avatar>
          </template>
          <p class="ma-0">An avatar rides in on <code>#lead</code>; the mode label on <code>eyebrow</code>.</p>
        </MpDialog>
      </div>
    `,
  }),
  args: {} as never,
  parameters: overlayDocs(),
  play: async ({ canvasElement }) => {
    await new Promise(resolve => setTimeout(resolve, 300))
    const first = canvasElement.querySelector<HTMLElement>('.v-btn')
    if (!first) throw new Error('No trigger to open')
    first.click()
  },
}

/** The width ramp. Open each to compare — the insets never change, only the measure. */
export const Sizes: Story = {
  render: () => ({
    components: { MpDialog },
    data: () => ({ which: '' as string }),
    template: `
      <div class="d-flex ga-2 flex-wrap">
        <div class="w-100 text-caption text-medium-emphasis">One opens at a time: click each button to open it.</div>
        <v-btn variant="outlined" class="text-none" @click="which = 'sm'">sm — 440</v-btn>
        <v-btn variant="outlined" class="text-none" @click="which = 'md'">md — 640</v-btn>
        <v-btn variant="outlined" class="text-none" @click="which = 'lg'">lg — 880</v-btn>

        <MpDialog :model-value="which === 'sm'" size="sm" title="sm — 440px" @update:model-value="which = ''">
          <p class="ma-0">Confirms and single-field prompts.</p>
        </MpDialog>
        <MpDialog :model-value="which === 'md'" size="md" title="md — 640px" @update:model-value="which = ''">
          <p class="ma-0">The default. Short forms and pickers.</p>
        </MpDialog>
        <MpDialog :model-value="which === 'lg'" size="lg" title="lg — 880px" @update:model-value="which = ''">
          <p class="ma-0">Preview and comparison surfaces.</p>
        </MpDialog>
      </div>
    `,
  }),
  args: {} as never,
  parameters: overlayDocs(),
  play: async ({ canvasElement }) => {
    await new Promise(resolve => setTimeout(resolve, 300))
    const first = canvasElement.querySelector<HTMLElement>('.v-btn')
    if (!first) throw new Error('No trigger to open')
    first.click()
  },
}

/**
 * The states that change the shell's behaviour: no footer, `flush` (the body brings its own
 * frame), `persistent` (scrim and Esc do nothing), `dismissible: false` (no close button either), `guarded` (they route through `close`
 * instead), and `#footerStart`.
 */
export const States: Story = {
  render: () => ({
    components: { MpDialog },
    data: () => ({ which: '' as string, guardNote: '' }),
    template: `
      <div class="d-flex ga-2 flex-wrap">
        <div class="w-100 text-caption text-medium-emphasis">One opens at a time: click each button to open it.</div>
        <v-btn variant="outlined" class="text-none" @click="which = 'nofooter'">No footer</v-btn>
        <v-btn variant="outlined" class="text-none" @click="which = 'flush'">Flush body</v-btn>
        <v-btn variant="outlined" class="text-none" @click="which = 'persistent'">Persistent</v-btn>
        <v-btn variant="outlined" class="text-none" @click="which = 'required'">Not dismissible</v-btn>
        <v-btn variant="outlined" class="text-none" @click="which = 'guarded'">Guarded</v-btn>
        <v-btn variant="outlined" class="text-none" @click="which = 'footerstart'">#footerStart</v-btn>
        <v-btn variant="outlined" class="text-none" @click="which = 'full'">Fullscreen</v-btn>

        <MpDialog :model-value="which === 'nofooter'" title="Connection details" @update:model-value="which = ''">
          <p class="ma-0">With no <code>#footer</code> slot the shell omits the divider and the band entirely.</p>
        </MpDialog>

        <MpDialog :model-value="which === 'flush'" flush title="Email preview" subtitle="Spring Refresh" @update:model-value="which = ''">
          <div class="pa-8 text-center text-medium-emphasis" style="background: rgb(var(--v-theme-background));">
            The body has no inset and no gap, so this stage runs edge to edge.
          </div>
        </MpDialog>

        <MpDialog :model-value="which === 'required'" :dismissible="false" title="Two-step sign-in is required">
          <p class="ma-0">It has to be done before going on, so there is no close button. The footer's button is the only way out.</p>
          <template #footer>
            <v-btn color="primary" variant="flat" class="text-none" @click="which = ''">Set up now</v-btn>
          </template>
        </MpDialog>

        <MpDialog :model-value="which === 'persistent'" persistent title="Verification required" subtitle="$249.00 · Visa ending 4242">
          <p class="ma-0">Esc and the scrim are inert — only a footer action closes this.</p>
          <template #footer>
            <v-btn variant="text" class="text-none" @click="which = ''">Cancel</v-btn>
            <v-btn color="primary" variant="flat" class="text-none" @click="which = ''">Approve</v-btn>
          </template>
        </MpDialog>

        <MpDialog
          :model-value="which === 'guarded'"
          guarded
          title="Edit segment"
          subtitle="You have unsaved changes"
          @close="guardNote = 'close was emitted — the host decides what happens next'"
        >
          <p class="ma-0">Press Esc or the close button: the shell emits <code>close</code> rather than closing itself.</p>
          <p v-if="guardNote" class="ma-0 text-medium-emphasis">{{ guardNote }}</p>
          <template #footer>
            <v-btn variant="text" class="text-none" @click="which = ''; guardNote = ''">Discard</v-btn>
            <v-btn color="primary" variant="flat" class="text-none" @click="which = ''; guardNote = ''">Save</v-btn>
          </template>
        </MpDialog>

        <MpDialog :model-value="which === 'footerstart'" title="Choose a template" subtitle="Step 2 of 3" @update:model-value="which = ''">
          <p class="ma-0">A left-aligned zone for a step control, held away from the primary pair by the shell.</p>
          <template #footerStart>
            <v-btn variant="text" class="text-none" prepend-icon="arrow-left" @click="which = ''">Back</v-btn>
          </template>
          <template #footer>
            <v-btn variant="text" class="text-none" @click="which = ''">Cancel</v-btn>
            <v-btn color="primary" variant="flat" class="text-none" @click="which = ''">Continue</v-btn>
          </template>
        </MpDialog>

        <MpDialog :model-value="which === 'full'" fullscreen title="Email preview" @update:model-value="which = ''">
          <div class="pa-8 text-center text-medium-emphasis">Edge-to-edge stage for preview surfaces.</div>
        </MpDialog>
      </div>
    `,
  }),
  args: {} as never,
  parameters: overlayDocs(),
  play: async ({ canvasElement }) => {
    await new Promise(resolve => setTimeout(resolve, 300))
    const first = canvasElement.querySelector<HTMLElement>('.v-btn')
    if (!first) throw new Error('No trigger to open')
    first.click()
  },
}

// ── Form layouts ────────────────────────────────────────────────────────────

/**
 * **A long scrolling form.** No field in it carries a margin: the gap between fields is
 * `component.dialog.gap`, stated once by the shell. The header and footer stay pinned while the body scrolls, and each
 * casts an edge shadow only while there is content hidden beneath it — scroll the body up and
 * down to watch them appear and clear. Sections come from `MpFormSection`, so the space around
 * every heading is the same one token.
 */
export const LongScrollingForm: Story = {
  render: () => launcher(`
    <MpDialog v-model="open" title="Campaign settings" subtitle="Spring Refresh · Draft">
      <MpFormSection title="General" />
      <MpFormGrid :cols="2">
        <v-text-field label="Campaign name *" model-value="Spring Refresh" class="mp-form-grid__full" />
        <v-text-field label="From name" model-value="Northwind Supply" />
        <v-text-field label="Reply-to" model-value="hello@northwind.test" type="email" />
        <v-text-field label="Subject line *" model-value="New season, new gear" class="mp-form-grid__full" />
        <v-textarea label="Preview text" rows="3" class="mp-form-grid__full" />
      </MpFormGrid>

      <MpFormSection title="Audience" description="Who receives this send." />
      <MpFormGrid :cols="2">
        <v-select label="List *" :items="['All contacts', 'Newsletter', 'VIP customers']" model-value="Newsletter" />
        <v-select label="Segment" :items="['None', 'Opened last 30 days', 'Lapsed 90 days']" model-value="None" />
        <v-select
          label="Exclude segments"
          class="mp-form-grid__full"
          :items="['Unsubscribed', 'Bounced', 'Recent purchasers', 'Employees']"
          :model-value="['Unsubscribed', 'Bounced', 'Recent purchasers']"
          multiple
          chips
        />
      </MpFormGrid>

      <MpFormSection title="Delivery" />
      <MpFormGrid :cols="2">
        <v-text-field label="Send date" type="date" model-value="2026-09-14" />
        <v-text-field label="Send time" type="time" model-value="09:30" />
        <v-select label="Time zone" class="mp-form-grid__full" :items="['UTC', 'Australia/Sydney', 'America/New_York']" model-value="Australia/Sydney" />
        <v-textarea label="Internal notes" rows="5" class="mp-form-grid__full" />
      </MpFormGrid>

      <MpFormSection title="Tracking" />
      <MpFormGrid>
        <v-checkbox label="Track opens" :model-value="true" />
        <v-checkbox label="Track link clicks" :model-value="true" />
        <v-checkbox label="Append UTM parameters" />
      </MpFormGrid>

      <template #footer>
        <v-btn variant="text" class="text-none" @click="open = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="open = false">Save campaign</v-btn>
      </template>
    </MpDialog>
  `, 'Open long form', true),
  parameters: overlayDocs(),
  args: {} as never,
}

/**
 * **Error states.** Every control type carries its message the same way and at the same
 * distance (`component.field.hintGap`). Note what does *not* happen: the fields without an
 * error reserve no space for one, so the rhythm is identical to the clean form above. That
 * reserved-but-empty message row is what used to produce the uneven vertical gaps.
 *
 * The disabled primary action is deliberate — it still meets 3:1 against the modal surface.
 */
export const ErrorStates: Story = {
  render: () => launcher(`
    <MpDialog v-model="open" title="New coupon" subtitle="Fix three fields to continue" icon="triangle-alert" tone="error">
      <MpFormSection title="General" />
      <MpFormGrid :cols="2">
        <v-text-field label="Coupon code *" model-value="" error-messages="Coupon code is required" />
        <v-text-field label="Discount *" model-value="-15" type="number" error-messages="Enter a value above zero" />
        <v-select
          label="Applies to *"
          class="mp-form-grid__full"
          :items="['All products', 'Selected collections', 'Selected products']"
          :model-value="null"
          error-messages="Choose what this coupon applies to"
        />
        <v-textarea label="Internal note" rows="3" class="mp-form-grid__full" hint="Not shown to customers" persistent-hint />
      </MpFormGrid>

      <MpFormSection title="Limits" />
      <MpFormGrid>
        <MpFormField label="Usage limit" error="Pick one before saving">
          <template #default="{ labelId, descriptionId }">
            <v-radio-group :model-value="null" :aria-labelledby="labelId" :aria-describedby="descriptionId">
              <v-radio value="none" label="Unlimited uses" />
              <v-radio value="capped" label="Limit total uses" />
            </v-radio-group>
          </template>
        </MpFormField>
      </MpFormGrid>

      <template #footer>
        <v-btn variant="text" class="text-none" @click="open = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" disabled>Create coupon</v-btn>
      </template>
    </MpDialog>
  `, 'Open form with errors', true),
  parameters: overlayDocs('720px'),
  args: {} as never,
}

/**
 * **Two columns with a trailing-action row.** The point of this story is the right edge. Both
 * columns are equal width; the full-width rows and the amount+delete rows all start on the same
 * left edge *and* finish on the same right edge, because the delete button occupies its own
 * fixed `component.control.height` track instead of eating into the input's width.
 *
 * It also mixes a floating-label field with a composite `MpFormField` in the same row, which is
 * the case that used to leave two neighbouring controls on different baselines.
 */
export const TwoColumnWithTrailingRow: Story = {
  render: () => ({
    components: { MpDialog, MpFormGrid, MpFormSection, MpFormField },
    data: () => ({
      open: true,
      tiers: [
        { id: 1, label: 'Bronze', amount: 25 },
        { id: 2, label: 'Silver', amount: 50 },
        { id: 3, label: 'Gold', amount: 100 },
      ],
    }),
    template: `
      <div>
        <v-btn variant="outlined" class="text-none" @click="open = true">Open two-column form</v-btn>
        <MpDialog v-model="open" title="Reward tiers" subtitle="Northwind Loyalty">
          <MpFormSection title="Programme" />
          <MpFormGrid :cols="2">
            <v-text-field label="Programme name *" model-value="Northwind Loyalty" class="mp-form-grid__full" />
            <v-text-field label="Points per dollar" model-value="1" type="number" />
            <v-select label="Currency" :items="['AUD', 'USD', 'NZD']" model-value="AUD" />
            <MpFormField label="Enrolment" hint="How members join." class="mp-form-grid__full">
              <template #default="{ labelId, descriptionId }">
                <v-chip-group :model-value="0" :aria-labelledby="labelId" :aria-describedby="descriptionId">
                  <v-chip filter>Automatic</v-chip>
                  <v-chip filter>Opt in</v-chip>
                  <v-chip filter>Invite only</v-chip>
                </v-chip-group>
              </template>
            </MpFormField>
          </MpFormGrid>

          <MpFormSection title="Tiers" description="Each tier needs a name and a spend threshold." />
          <MpFormGrid :cols="2">
            <div v-for="tier in tiers" :key="tier.id" class="mp-form-grid__trailing">
              <MpFormGrid :cols="2">
                <v-text-field label="Tier name" :model-value="tier.label" />
                <v-text-field label="Spend threshold" :model-value="tier.amount" type="number" prepend-inner-icon="dollar-sign" />
              </MpFormGrid>
              <v-btn icon="trash-2" variant="text" size="small" density="comfortable" :aria-label="'Remove ' + tier.label" />
            </div>
            <v-btn variant="text" class="text-none mp-form-grid__full align-self-start" prepend-icon="plus">Add tier</v-btn>
          </MpFormGrid>

          <template #footer>
            <v-btn variant="text" class="text-none" @click="open = false">Cancel</v-btn>
            <v-btn color="primary" variant="flat" class="text-none" @click="open = false">Save tiers</v-btn>
          </template>
        </MpDialog>
      </div>
    `,
  }),
  parameters: overlayDocs('720px'),
  args: {} as never,
}

// ── Regression check ────────────────────────────────────────────────────────

/**
 * **The regression check.** Three different modals rendered at once so their geometry can be
 * compared without opening anything: a title-only confirm at `sm`, a title+subtitle form at
 * `md`, and an eyebrow+lead picker at `lg`.
 *
 * What to look at, left to right:
 * - **Header height** follows the lines: 61px with a title, 81px with a subtitle, 79px with an
 *   eyebrow. In all three the first line is 20px below the band's top edge and the last line
 *   20px above its bottom edge, the same inset as the sides.
 * - **Close button** sits on the title's centre line in all three (measured delta: 0), including
 *   the two that carry a lead icon.
 * - **Left edge** — every field starts 21px from the card edge in all three (20 inset + 1
 *   border). A title indents past a lead icon when one is present; that is what a lead is for.
 * - **Right edge** — the close button, the fields and the primary action all finish on that same
 *   21px in all three.
 * - **Footer** — secondary then primary, right-aligned, `footerGap` (8) between them.
 *
 * The frames are deliberately equal width, so the comparison is about geometry rather than the
 * size ramp — `Sizes` covers the ramp.
 *
 * The `contained` / `retain-focus` / `scrim` / `scroll-strategy` attributes below are
 * story-only: they let three overlays render in place instead of teleporting to `<body>` and
 * fighting each other for focus. Never use them in app code.
 */
export const SideBySideRegression: Story = {
  render: () => ({
    components: { MpDialog, MpConfirmDialog, MpListRow, MpFormGrid, MpFormSection },
    data: () => ({ frameStyle: 'position: relative; overflow: hidden; height: 560px; flex: 1 1 360px; min-width: 340px;' }),
    template: `
      <div class="d-flex ga-6 align-start flex-wrap">
        <div :style="frameStyle">
          <div class="text-caption text-medium-emphasis mb-2">MpConfirmDialog · sm · title only</div>
          <MpConfirmDialog
            model-value
            contained
            persistent
            :retain-focus="false"
            :scrim="false"
            scroll-strategy="none"
            title="Delete this segment?"
            message="Contacts stay in your account. Any journey using this segment stops targeting it."
            confirm-label="Delete segment"
            danger
          />
        </div>

        <div :style="frameStyle">
          <div class="text-caption text-medium-emphasis mb-2">MpDialog · md · title + subtitle</div>
          <MpDialog
            model-value
            contained
            persistent
            :retain-focus="false"
            :scrim="false"
            scroll-strategy="none"
            title="Rename dashboard"
            subtitle="Visible to everyone with access"
          >
            <MpFormGrid>
              <v-text-field label="Dashboard name" model-value="Lifecycle Health" />
              <v-select label="Folder" :items="['None', 'Lifecycle', 'Revenue']" model-value="Lifecycle" />
            </MpFormGrid>
            <template #footer>
              <v-btn variant="text" class="text-none">Cancel</v-btn>
              <v-btn color="primary" variant="flat" class="text-none">Save changes</v-btn>
            </template>
          </MpDialog>
        </div>

        <div :style="frameStyle">
          <div class="text-caption text-medium-emphasis mb-2">MpDialog · lg · eyebrow + lead</div>
          <MpDialog
            model-value
            contained
            persistent
            :retain-focus="false"
            :scrim="false"
            scroll-strategy="none"
            size="lg"
            eyebrow="New widget"
            title="Choose a data source"
          >
            <template #lead>
              <v-avatar size="44" variant="tonal" color="primary"><v-icon>database</v-icon></v-avatar>
            </template>
            <MpListRow variant="boxed" title="Marketing Cloud" eyebrow="Campaigns, journeys, sends">
              <template #lead><v-icon size="18">megaphone</v-icon></template>
            </MpListRow>
            <MpListRow variant="boxed" title="Commerce Cloud" eyebrow="Orders, products, revenue">
              <template #lead><v-icon size="18">shopping-cart</v-icon></template>
            </MpListRow>
            <template #footerStart>
              <v-btn variant="text" class="text-none" prepend-icon="arrow-left">Back</v-btn>
            </template>
            <template #footer>
              <v-btn variant="text" class="text-none">Cancel</v-btn>
              <v-btn color="primary" variant="flat" class="text-none">Continue</v-btn>
            </template>
          </MpDialog>
        </div>
      </div>
    `,
  }),
  parameters: { canvas: 'full' },
  args: {} as never,
}

// ── Composed example ────────────────────────────────────────────────────────

/**
 * **In context.** A real "add a widget source" picker: a scrolling list of `MpListRow`s in
 * the body, a two-button footer. Nothing here sets a padding — every edge in the dialog
 * comes from `component.dialog.*`, and the rows come from `component.listItem.*`. It starts
 * closed: press **Add widget**.
 */
export const InContextSourcePicker: Story = {
  render: () => ({
    components: { MpDialog, MpListRow },
    data: () => ({
      open: false,
      selected: 'marketing',
      sources: [
        { id: 'marketing', label: 'Marketing Cloud', caption: 'Campaigns, journeys, sends', icon: 'megaphone' },
        { id: 'commerce', label: 'Commerce Cloud', caption: 'Orders, products, revenue', icon: 'shopping-cart' },
        { id: 'service', label: 'Service Cloud', caption: 'Tickets, CSAT, response time', icon: 'headset' },
        { id: 'retail', label: 'Retail Cloud', caption: 'Stores, registers, POS sales', icon: 'store' },
      ],
    }),
    template: `
      <div>
        <v-btn variant="outlined" class="text-none" @click="open = true">Add widget</v-btn>
        <MpDialog v-model="open" size="sm" eyebrow="New widget" title="Choose a data source">
          <template #lead>
            <v-avatar size="44" variant="tonal" color="primary"><v-icon>database</v-icon></v-avatar>
          </template>

          <MpListRow
            v-for="s in sources"
            :key="s.id"
            clickable
            variant="boxed"
            :title="s.label"
            :eyebrow="s.caption"
            @click="selected = s.id"
          >
            <template #lead><v-icon size="18">{{ s.icon }}</v-icon></template>
            <template #trailing>
              <v-icon v-if="selected === s.id" size="18" color="primary">circle-check</v-icon>
            </template>
          </MpListRow>

          <template #footer>
            <v-btn variant="text" class="text-none" @click="open = false">Cancel</v-btn>
            <v-btn color="primary" variant="flat" class="text-none" @click="open = false">Continue</v-btn>
          </template>
        </MpDialog>
      </div>
    `,
  }),
  args: {} as never,
}

/** The dialog at a 375px viewport (canvas only; a docs frame is as wide as the page). */
export const Mobile375: Story = {
  globals: { viewport: { value: 'mobile375', isRotated: false } },
  parameters: overlayDocs(),
  render: () => launcher(`
    <MpDialog v-model="open" title="Move to folder" subtitle="Spring Refresh">
      <p class="ma-0">Below <code>layout.breakpointCompact</code> (640) all three bands drop to <code>paddingCompact</code> (16), the same way MpDrawerWrapper collapses.</p>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="open = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="open = false">Move</v-btn>
      </template>
    </MpDialog>
  `, 'Open dialog', true),
  args: {} as never,
}
