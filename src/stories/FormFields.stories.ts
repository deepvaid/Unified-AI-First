/**
 * Unified Field Style Stories — static top label
 *
 * All outlined Vuetify fields (v-text-field, v-select, v-textarea, v-autocomplete,
 * v-combobox) share a single visual baseline defined in settings-form.scss:
 *   • Static top label (the `label` prop, rendered above the box — Stripe/Polaris
 *     pattern): 13px/500 `text.label`, --text-secondary, calm on focus AND error;
 *     see settings-form.scss's specificity-contract comment before adding any
 *     new label-color rule
 *   • Size ramp from the `density` prop: compact → sm 32 · comfortable → md 40
 *     (the theme default, = control.height so fields align with buttons) ·
 *     default → lg 48
 *   • 10px border radius, transparent fill (no resting tint)
 *   • 1px --border-strong hairline at rest (dark-mode-aware), darker on hover
 *   • 2px primary border on focus, 2px error-color border on error — NEITHER has
 *     a glow ring; the border width itself is the only focus/error cue
 *   • Placeholder: solid --text-muted, always visible on an empty field —
 *     example values only, never a restated label
 *   • Full-opacity disabled container, muted text and label, lighter border
 *
 * Settings pages inherit this baseline unchanged; every field uses the `label`
 * prop (one label language — MpFormField renders the identical label for
 * composite controls). The AppBar command-search and the MpDataTableToolbar
 * search intentionally override to a pill shape (placeholder + aria-label, no
 * label, no headroom).
 */
import type { Meta, StoryObj } from '@storybook/vue3'
import { computed, nextTick, onMounted, ref } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpFormField from '@/components/MpFormField.vue'
import { liquidskyDocs } from '@/stories/storyTemplate'
import { constrain, overlayDocs } from '@/stories/decorators'

const meta: Meta = {
  title: 'Patterns/Form Fields',
  tags: ['autodocs', 'liquidsky'],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('patterns-form-fields') + `
## Unified Field Baseline — static top label

Every outlined form control in the app shares a single visual style — a **static
label above the field box** (the Stripe / Shopify Polaris pattern; it replaced the
Flowbite floating-notch label, see DESIGN_AUDIT.md "Field rework"):
- **Label** – the \`label\` prop, rendered above the box: 13px/500 (\`text.label\`),
  \`--text-secondary\`, 6px (\`field.labelGap\`) above the border, flush with its left
  edge. The label stays **calm on focus and on error** — the 2px border and the
  message carry the state. A labelled field reserves \`labelHeight + labelGap\`
  (24px) of headroom; a placeholder+aria-label field reserves nothing.
- **Sizes** – one ramp from the \`density\` prop:
  \`compact\` → **sm 32** · \`comfortable\` → **md 40** (the theme default — equal to
  \`control.height\`, so a field, a button and a toolbar control share one baseline) ·
  \`default\` → **lg 48**
- **Shape** – 10px border radius, **transparent** fill at rest (no tint)
- **Border** – Flat 1px \`--border-strong\` at rest (dark-mode-aware), darker on hover
- **Focus** – Primary-color border, **2px**, no box-shadow ring
- **Error** – Error-color border, **2px**, no box-shadow ring
- **Placeholder** – solid \`--text-muted\`, always visible while the field is empty.
  Example values only; it never restates the label
- **Disabled** – Full opacity, muted text/label, lighter border
- **Readonly** – opt-in: \`class="mp-field-readonly"\` beside the \`readonly\` prop
  (Vuetify has no readonly root class). Secondary fill, subtle hairline that never
  promotes to the 2px focus border, value stays \`--text-primary\` — filled and calm,
  clearly not editable, clearly not disabled
- **Success** – opt-in: \`class="mp-field-success"\` paints a 2px success border and a
  green message; add \`append-inner-icon="circle-check"\` for the trailing check.
  Error always wins when both apply. The label stays calm on success, like on error

### Rules
- \`variant="outlined"\` and \`density="comfortable"\` are the **theme defaults** — don't restate
  them on the tag. The selection controls (\`v-checkbox\`, \`v-radio-group\`,
  \`v-switch\`, \`v-slider\`, \`v-number-input\`, \`v-btn-toggle\`, \`v-chip-group\`) have the same
  defaults, so a checkbox group and the fields above it sit on one rhythm.
- **Always pass a \`label\`, not a bare \`placeholder\`** — the top label is the field's
  name; a placeholder is example text inside the box. The two exceptions are chrome:
  toolbar searches and table-cell inline editors use \`placeholder\` + \`aria-label\`
  (no label → no headroom, so they stay flush in a 40px control row).
- **One required mark:** a trailing \` *\` in the label text, or \`required\` on \`MpFormField\` /
  \`MpFormSection\`. Never an asterisk inside a placeholder.
- Never pass \`rounded="pill"\` — or any \`rounded\` — on standard form fields. The AppBar search
  and the \`MpDataTableToolbar\` search are the only two exceptions.
- Do not add local \`background\` or \`box-shadow\` overrides to fields — let the baseline apply.
- **Don't set \`hide-details\`** to tidy up spacing. The default is \`"auto"\`, which reserves no
  height when there is no message; bare \`hide-details\` permanently suppresses validation and
  hints. Keep it only for a dense toolbar filter, with a comment saying so.
- **Textarea height comes from \`rows\`** — 3 for a normal message, 5 for long-form. Never a CSS
  height.
- \`density="compact"\` (sm) is for genuinely dense chrome — table-cell editors, tight
  side panels; forms use the default md.
- **Hints:** a transient \`hint\` shows on focus — use it for input-format guidance ("YYYY-MM-DD").
  Anything the user needs *before* focusing (consequences, defaults, scope) is \`persistent-hint\`.
- **Counters** (\`counter="60"\`) only turn red when a validation rule actually invalidates the
  field — Vuetify's counter doesn't self-invalidate, so always pair it with a max-length rule.
- **Prefix/suffix** (\`prefix="$"\`, \`suffix="cm"\`) render muted — they're chrome, not content.
  There is deliberately no boxed-addon segment style.
- **One date from a calendar:** a \`readonly\` field with \`append-inner-icon="calendar"\` that
  opens a \`v-date-picker\` in a \`v-menu\` — see \`Date Field\`. There is no wrapper component.
  A date range on a report is \`MpDateRangeSelect\`.

### Spacing between fields — not a field's job (Phase 6)
A field sets **zero external margin**. The container owns the rhythm:

- \`MpFormGrid\` — one or two columns on \`component.field.groupGap\` (16), plus
  \`mp-form-grid__full\` and \`mp-form-grid__trailing\` for the two row shapes that were being
  hand-rolled six different ways.
- \`MpFormSection\` — the one in-form section heading, owning \`component.field.sectionGap\` (24).
- \`MpFormField\` — label + hint/error + aria for **composite** controls only (chip groups, radio
  groups, tile pickers). Never around a Vuetify input; those own their own label.
- Inside \`MpDialog\` / \`MpDrawerWrapper\` the body is already a 16px flex column, so a bare stack of
  fields needs no container at all.

An \`mb-4\` on a field inside a shell body used to land *on top of* the shell's 16px gap and
render 32. 275 of them were deleted in Phase 6; don't add the 276th.
        `,
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof meta>

export const AllStates: Story = {
  name: 'All States',
  parameters: { controls: { disable: true } },
  render: () => ({
    setup() {
      const text = ref('Hello World')
      const empty = ref('')
      return { text, empty }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Text Field — all states</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Default (empty)</div>
            <v-text-field
              v-model="empty"
              label="Company name"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Default (filled)</div>
            <v-text-field
              v-model="text"
              label="Company name"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Disabled</div>
            <v-text-field
              model-value="Locked value"
              label="Company name"
              disabled
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Read-only</div>
            <v-text-field
              model-value="Read-only value"
              label="Company name"
              readonly
              class="mp-field-readonly"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Error</div>
            <v-text-field
              model-value=""
              label="Company name"
              error-messages="This field is required"
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Helper text</div>
            <v-text-field
              model-value=""
              label="Subdomain"
              hint="This will be part of your store URL"
              persistent-hint
            />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

export const LabelStates: Story = {
  name: 'Label States',
  parameters: { controls: { disable: true } },
  render: (_args, context) => ({
    setup() {
      const empty = ref('')
      const filled = ref('Scooter Village')
      const emptyIcon = ref('')
      // The native `autofocus` HTML attribute races Vuetify's own focus
      // listener: the input becomes document.activeElement, but the
      // `@focus` handler that flips VField's internal `focused` ref (and
      // therefore the .v-field--focused class this baseline's focus rules
      // key off) attaches in Vuetify's mounted hook — which can run after
      // the browser has already fired the autofocus event. Result: the
      // input is focused but renders as if it isn't. Calling the exposed
      // .focus() method after nextTick() sidesteps the race entirely.
      //
      // Canvas only: on the docs page a focus call would take focus from the reader and
      // scroll the page down to this story.
      const focusedFieldRef = ref()
      onMounted(() => {
        if (context.viewMode !== 'docs') nextTick(() => focusedFieldRef.value?.focus())
      })
      return { empty, filled, emptyIcon, focusedFieldRef }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-1">Static top label — one spec across every state</h3>
        <p class="text-caption text-medium-emphasis mb-4">
          The label is 13px/500 --text-secondary in every state except disabled — focus and
          error are carried by the 2px border and the message, never by recoloring the label.
          In the canvas the focused specimen takes focus on load, so the calm label and no-glow
          border are visible without clicking anything; on the docs page, click it.
        </p>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Empty — placeholder visible</div>
            <v-text-field v-model="empty" label="Account name" placeholder="e.g. Scooter Village" hide-details />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Filled</div>
            <v-text-field v-model="filled" label="Account name" hide-details />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Focused — border 2px primary, label calm</div>
            <v-text-field ref="focusedFieldRef" v-model="emptyIcon" label="Email address" prepend-inner-icon="mail" hide-details />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Required — trailing * in the label text</div>
            <v-text-field model-value="" label="Company name *" hide-details />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Error — border + message carry it, label calm</div>
            <v-text-field model-value="" label="Company name *" error-messages="This field is required" />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Disabled — label joins the muted ink</div>
            <v-text-field model-value="Locked value" label="Company name" disabled hide-details />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

export const Sizes: Story = {
  name: 'Sizes',
  parameters: { controls: { disable: true } },
  render: () => ({
    setup() {
      const values = ref({ sm: '', md: '', lg: '', ssm: 'Active', smd: 'Active', slg: 'Active' })
      return { values }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-1">Size ramp — component.field.height</h3>
        <p class="text-caption text-medium-emphasis mb-4">
          One ramp, mapped from Vuetify's density prop: compact → sm 32 · comfortable → md 40
          (the theme default — equal to control.height, so a field and a button share one
          baseline) · default → lg 48. The label spec never changes with size. A field with no
          label (last row) reserves no headroom, so its box top aligns with a button's.
        </p>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">sm — density="compact" (32px)</div>
            <v-text-field v-model="values.sm" label="Label" density="compact" hide-details />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">md — theme default (40px)</div>
            <v-text-field v-model="values.md" label="Label" hide-details />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">lg — density="default" (48px)</div>
            <v-text-field v-model="values.lg" label="Label" density="default" hide-details />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-select v-model="values.ssm" :items="['Active','Paused']" label="Status" density="compact" hide-details />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-select v-model="values.smd" :items="['Active','Paused']" label="Status" hide-details />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-select v-model="values.slg" :items="['Active','Paused']" label="Status" density="default" hide-details />
          </v-col>
          <v-col cols="12">
            <div class="text-caption text-medium-emphasis mb-1">Unlabelled chrome field beside a button — both boxes 40px, tops flush</div>
            <div class="d-flex ga-3 align-start" style="max-width: var(--mp-layout-drawerWidth)">
              <v-text-field placeholder="Search records…" aria-label="Search records" prepend-inner-icon="search" hide-details />
              <v-btn color="primary" variant="flat" class="text-none">Search</v-btn>
            </div>
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

export const SearchField: Story = {
  name: 'Search Field',
  parameters: { controls: { disable: true } },
  render: () => ({
    setup() {
      const query = ref('')
      return { query }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Search — toolbar / filter variant</h3>
        <v-row>
          <v-col cols="12" sm="6">
            <div class="text-caption text-medium-emphasis mb-1">md (default, 40px) — control rows and toolbars</div>
            <v-text-field
              v-model="query"
              placeholder="Search…"
              aria-label="Search"
              prepend-inner-icon="search"
              clearable
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6">
            <div class="text-caption text-medium-emphasis mb-1">sm (density="compact", 32px) — dense side panels</div>
            <v-text-field
              v-model="query"
              density="compact"
              placeholder="Search records…"
              aria-label="Search records"
              prepend-inner-icon="search"
              clearable
              hide-details
            />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

export const SelectAndCombobox: Story = {
  name: 'Select & Combobox',
  parameters: { controls: { disable: true } },
  render: () => ({
    setup() {
      const single = ref('')
      const multi = ref<string[]>(['Email', 'SMS'])
      return { single, multi }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Select / Combobox — unified style</h3>
        <v-row>
          <v-col cols="12" sm="6">
            <div class="text-caption text-medium-emphasis mb-1">Single select</div>
            <v-select
              v-model="single"
              :items="['Active', 'Inactive', 'Pending', 'Archived']"
              label="Status"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6">
            <div class="text-caption text-medium-emphasis mb-1">Multi-select with chips</div>
            <v-select
              v-model="multi"
              :items="['Email', 'SMS', 'Push', 'In-app']"
              label="Channels"
              multiple
              chips
              closable-chips
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6">
            <div class="text-caption text-medium-emphasis mb-1">Select — disabled</div>
            <v-select
              model-value="Active"
              :items="['Active']"
              label="Status"
              disabled
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6">
            <div class="text-caption text-medium-emphasis mb-1">sm (density="compact") — dense chrome; aria-label, no top label</div>
            <v-select
              v-model="single"
              :items="['All statuses', 'Active', 'Inactive', 'Pending']"
              aria-label="Status filter"
              density="compact"
              hide-details
            />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

export const TextareaField: Story = {
  name: 'Textarea',
  parameters: { controls: { disable: true } },
  render: () => ({
    setup() {
      const body = ref('')
      return { body }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Textarea — same baseline</h3>
        <v-row>
          <v-col cols="12" sm="6">
            <v-textarea
              v-model="body"
              label="Message body"
              rows="4"
              placeholder="Type your message here…"
              hint="Markdown is supported"
              persistent-hint
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-textarea
              model-value="This field is disabled."
              label="Internal notes"
              rows="4"
              disabled
              hide-details
            />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

export const WithIcons: Story = {
  name: 'With Icons',
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Fields with icons</h3>
        <v-row>
          <v-col cols="12" sm="6">
            <v-text-field
              label="Email"
              prepend-inner-icon="mail"
              placeholder="hello@example.com"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-text-field
              label="Website"
              prepend-inner-icon="globe"
              append-inner-icon="external-link"
              placeholder="https://example.com"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-text-field
              label="Password"
              type="password"
              prepend-inner-icon="lock"
              append-inner-icon="eye-off"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-text-field
              label="Revenue"
              prefix="$"
              placeholder="0.00"
              hide-details
            />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

/**
 * The layout primitives doing the work together: `MpFormSection` for each heading, `MpFormGrid`
 * for each group, `MpFormField` for the one composite control. There is no spacing utility in
 * this markup — every gap is a token, and the fields carry no margins of their own.
 */
export const FormLayout: Story = {
  name: 'Form Layout Example',
  parameters: { controls: { disable: true } },
  render: () => ({
    components: { MpFormGrid, MpFormSection, MpFormField },
    setup() {
      const form = ref({ name: '', email: '', timezone: '', notes: '', channel: 0 })
      return { form }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Typical form layout</h3>
        <!-- The card body is the form's container, so it owns the rhythm, as a shell body does:
             MpFormSection's heading-only mode takes its air from the gap around it. -->
        <v-card flat border rounded="lg" class="d-flex flex-column" style="max-width: var(--mp-component-dialog-width-md); padding: var(--mp-component-card-padding); gap: var(--mp-component-field-groupGap);">
          <MpFormSection title="Profile" />
          <MpFormGrid :cols="2">
            <v-text-field
              v-model="form.name"
              label="Full name *"
              prepend-inner-icon="user"
              class="mp-form-grid__full"
            />
            <v-text-field v-model="form.email" label="Email" type="email" prepend-inner-icon="mail" />
            <v-select
              v-model="form.timezone"
              :items="['UTC-8 (PST)', 'UTC-5 (EST)', 'UTC+0 (GMT)', 'UTC+5:30 (IST)']"
              label="Timezone"
            />
            <v-textarea v-model="form.notes" label="Notes" rows="3" class="mp-form-grid__full" />
          </MpFormGrid>

          <MpFormSection title="Contact preference" />
          <MpFormGrid>
            <MpFormField label="How we reach you" hint="Used for service notices, never marketing.">
              <template #default="{ labelId, descriptionId }">
                <v-chip-group v-model="form.channel" :aria-labelledby="labelId" :aria-describedby="descriptionId">
                  <v-chip filter>Email</v-chip>
                  <v-chip filter>SMS</v-chip>
                  <v-chip filter>In-app only</v-chip>
                </v-chip-group>
              </template>
            </MpFormField>
          </MpFormGrid>

          <div class="d-flex justify-end ga-2 mt-2">
            <v-btn class="text-none">Cancel</v-btn>
            <v-btn color="primary" variant="flat" class="text-none">Save changes</v-btn>
          </div>
        </v-card>
      </div>
    `,
  }),
}

/**
 * Fixtures for the open-menu state matrix below (UX-008 checkmark, grouping, truncation,
 * scrolling, disabled items). Vuetify's `items` prop accepts plain strings alongside
 * `{ type: 'subheader' }` entries in the same array — no custom slot needed for the
 * recessed, non-interactive group headers (docs/ui-system-audit/00-reference-research.md §1).
 */
const groupedAssigneeItems = [
  { type: 'subheader', title: 'Sales' },
  'Jordan Lee',
  'Casey Kim',
  { type: 'subheader', title: 'Marketing' },
  'Alex Rivera',
  'Sam Patel',
  { type: 'subheader', title: 'Support' },
  'Morgan Blake',
]

const longLabelItems = [
  'Premium Wireless Noise-Cancelling Over-Ear Headphones — Midnight Black',
  'Organic Cotton Crewneck T-Shirt, Unisex, Made in Portugal',
  'Stainless Steel Insulated Water Bottle with Bamboo Lid, 750ml',
  'Limited Edition Hand-Poured Soy Candle — Sea Salt & Driftwood',
]

const manyCountryItems = [
  'Argentina', 'Australia', 'Austria', 'Belgium', 'Brazil', 'Canada', 'Chile',
  'Colombia', 'Denmark', 'Egypt', 'Finland', 'France', 'Germany', 'Greece',
  'India', 'Indonesia', 'Ireland', 'Italy', 'Japan', 'Kenya', 'Malaysia',
  'Mexico', 'Netherlands', 'New Zealand', 'Norway', 'Philippines', 'Poland',
  'Portugal', 'Singapore', 'South Africa', 'South Korea', 'Spain', 'Sweden',
  'Switzerland', 'Thailand', 'United Kingdom', 'United States', 'Vietnam',
]

const statusItemsWithDisabled = [
  { title: 'Active', value: 'active' },
  { title: 'Paused', value: 'paused' },
  { title: 'Archived', value: 'archived', disabled: true },
]

// Six of the stories below open a menu on load (the five "Select —" stories and "Autocomplete —
// No Matches"). Each carries `overlayDocs()`, so on the docs page it renders in its own frame and
// the open menus cannot stack on one page.

/** Menu pre-opened with "Active" already selected — the active row shows the UX-008 trailing
 * checkmark (global.scss `.v-overlay .v-list-item--active[aria-selected='true']`), composed with
 * the existing tint rather than replacing it, per reference-research §1. */
export const SelectedWithCheckmark: Story = {
  name: 'Select — Selected (Checkmark)',
  parameters: { controls: { disable: true }, ...overlayDocs('380px') },
  render: () => ({
    setup() {
      const status = ref('Active')
      const menu = ref(true)
      return { status, menu }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Select — menu open, item selected</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-select
              v-model="status"
              v-model:menu="menu"
              :items="['Active', 'Inactive', 'Pending', 'Archived']"
              label="Status"
              hide-details
            />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

const channelItems = ['Email', 'SMS', 'Push', 'In-app', 'WhatsApp', 'Web push']

/**
 * Choosing several values. The field is a `v-autocomplete`, so people can type in it to narrow the
 * list (see **Typing**). Each chosen value is a chip in the field with its own remove button
 * (`multiple chips closable-chips`); the field grows a line when the chips do not fit, it never
 * scrolls sideways. This is the design for LiquidSky's `MpDropdown` with several values.
 *
 * Use a plain `v-select` for several values only when the list is a handful of fixed options
 * that nobody would search.
 */
export const MultipleWithChips: Story = {
  name: 'Select — Multiple (Chips)',
  parameters: { controls: { disable: true } },
  // A dialog's measure: at full width six chips fit on one line, and the field never grows.
  decorators: [constrain('dialog')],
  render: () => ({
    setup() {
      const two = ref(['Email', 'SMS'])
      const many = ref([...channelItems])
      const none = ref<string[]>([])
      const countries = ref(['Australia', 'Canada'])
      return { two, many, none, countries, channelItems, manyCountryItems }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Select — several values as chips</h3>
        <v-row>
          <v-col cols="12" sm="6">
            <div class="text-caption text-medium-emphasis mb-1">Two chosen</div>
            <v-autocomplete v-model="two" :items="channelItems" label="Channels" multiple chips closable-chips />
          </v-col>
          <v-col cols="12" sm="6">
            <div class="text-caption text-medium-emphasis mb-1">None chosen: the placeholder shows</div>
            <v-autocomplete v-model="none" :items="channelItems" label="Channels" placeholder="Any channel" multiple chips closable-chips />
          </v-col>
          <v-col cols="12" sm="6">
            <div class="text-caption text-medium-emphasis mb-1">Many chosen: the field grows</div>
            <v-autocomplete v-model="many" :items="channelItems" label="Channels" multiple chips closable-chips />
          </v-col>
          <v-col cols="12" sm="6">
            <div class="text-caption text-medium-emphasis mb-1">A long list</div>
            <v-autocomplete v-model="countries" :items="manyCountryItems" label="Ships to" multiple chips closable-chips />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

/** The menu of a multiple select: every row has a checkbox, the menu stays open while values are
 * chosen, and the chosen rows keep the selected tint. */
export const MultipleMenuOpen: Story = {
  name: 'Select — Multiple (Menu Open)',
  parameters: { controls: { disable: true }, ...overlayDocs('440px') },
  render: () => ({
    setup() {
      const channels = ref(['Email', 'SMS'])
      const menu = ref(true)
      return { channels, menu, channelItems }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Select — several values, menu open</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-autocomplete v-model="channels" v-model:menu="menu" :items="channelItems" label="Channels" multiple chips closable-chips hide-details />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

/** Typing in the field narrows the list to the values that match. The chosen chips stay in the
 * field with the typed text on the line below them, and the text stays after a value is chosen,
 * so several matches can be chosen one after another; it clears when the field loses focus. */
export const MultipleTyping: Story = {
  name: 'Select — Multiple (Typing)',
  parameters: { controls: { disable: true }, ...overlayDocs('440px') },
  render: () => ({
    setup() {
      const countries = ref(['Australia', 'Canada'])
      return { countries, manyCountryItems }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Select — several values, typing to narrow the list</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Typed "un"</div>
            <v-autocomplete v-model="countries" :items="manyCountryItems" label="Ships to" multiple chips closable-chips hide-details data-typing="un" />
          </v-col>
        </v-row>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    // Types the way a keyboard does.
    const input = canvasElement.querySelector<HTMLInputElement>('[data-typing="un"] input')
    if (!input) return
    input.focus()
    // The field clears its text when it takes focus, a tick later: type after that.
    await new Promise(resolve => setTimeout(resolve, 300))
    input.value = 'un'
    input.dispatchEvent(new Event('input', { bubbles: true }))
  },
}

/** "Select all" is the first row of the menu, above a rule. It is checked when every value is
 * chosen, half-checked when some are, and choosing it again clears the field. */
export const MultipleSelectAll: Story = {
  name: 'Select — Multiple (Select All)',
  parameters: { controls: { disable: true }, ...overlayDocs('480px') },
  render: () => ({
    setup() {
      const channels = ref(['Email', 'SMS'])
      const menu = ref(true)
      const all = computed(() => channels.value.length === channelItems.length)
      const some = computed(() => channels.value.length > 0 && !all.value)
      function toggleAll() {
        channels.value = all.value ? [] : [...channelItems]
      }
      return { channels, menu, channelItems, all, some, toggleAll }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Select — several values, with Select all</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-autocomplete v-model="channels" v-model:menu="menu" :items="channelItems" label="Channels" multiple chips closable-chips hide-details>
              <template #prepend-item>
                <v-list-item title="Select all" @click="toggleAll">
                  <template #prepend>
                    <v-checkbox-btn :model-value="all" :indeterminate="some" tabindex="-1" />
                  </template>
                </v-list-item>
                <v-divider class="my-1" />
              </template>
            </v-autocomplete>
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

/** Menu pre-opened with items grouped under subheaders ("Sales" / "Marketing" / "Support") — group
 * headers are visually recessed and non-interactive, never a clickable row. */
export const GroupedOptions: Story = {
  name: 'Select — Grouped Options',
  parameters: { controls: { disable: true }, ...overlayDocs('480px') },
  render: () => ({
    setup() {
      const assignee = ref('Jordan Lee')
      const menu = ref(true)
      return { assignee, menu, groupedAssigneeItems }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Select — grouped with subheaders</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-select
              v-model="assignee"
              v-model:menu="menu"
              :items="groupedAssigneeItems"
              label="Assign to"
              hide-details
            />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

/** Long option text truncates instead of wrapping or widening the field — both in the closed
 * field's selected value and in each open-menu row. */
export const LongLabels: Story = {
  name: 'Select — Long Labels',
  parameters: { controls: { disable: true }, ...overlayDocs('380px') },
  render: () => ({
    setup() {
      const closedValue = ref(longLabelItems[0])
      const openValue = ref(longLabelItems[1])
      const menu = ref(true)
      // A select's menu grows to its longest option. Held to the field's width, its rows truncate.
      const openField = ref<{ $el: HTMLElement } | null>(null)
      const menuWidth = ref<number>()
      onMounted(() => { menuWidth.value = openField.value?.$el.offsetWidth })
      return { closedValue, openValue, menu, longLabelItems, openField, menuWidth }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Select — long option text truncates</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Closed — selected value truncates</div>
            <v-select
              v-model="closedValue"
              :items="longLabelItems"
              label="Product"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <div class="text-caption text-medium-emphasis mb-1">Open — menu rows truncate</div>
            <v-select
              ref="openField"
              v-model="openValue"
              v-model:menu="menu"
              :items="longLabelItems"
              :menu-props="{ maxWidth: menuWidth }"
              label="Product"
              hide-details
            />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

/** 38 options pre-opened — the menu's default 310px max-height (VSelect's built-in cap) scrolls
 * internally instead of growing to fit every row. */
export const ManyOptionsScroll: Story = {
  name: 'Select — Many Options (Scroll)',
  parameters: { controls: { disable: true }, ...overlayDocs('520px') },
  render: () => ({
    setup() {
      const country = ref('')
      const menu = ref(true)
      return { country, menu, manyCountryItems }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Select — many options, menu scrolls internally</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-select
              v-model="country"
              v-model:menu="menu"
              :items="manyCountryItems"
              label="Country"
              hide-details
            />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

/** Menu pre-opened with "Archived" disabled (can't file back into it directly) — Vuetify's
 * built-in disabled row treatment: muted text, no hover/active state, unclickable. Uses
 * `item-props` so each item object's own `disabled` flag reaches the underlying `v-list-item`. */
export const DisabledItem: Story = {
  name: 'Select — Disabled Item',
  parameters: { controls: { disable: true }, ...overlayDocs('340px') },
  render: () => ({
    setup() {
      const status = ref('active')
      const menu = ref(true)
      return { status, menu, statusItemsWithDisabled }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Select — one option disabled</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-select
              v-model="status"
              v-model:menu="menu"
              :items="statusItemsWithDisabled"
              item-props
              label="Status"
              hide-details
            />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

/** Vuetify's built-in `loading` prop — a linear progress bar replaces the resting border while
 * a value is being fetched. Works the same on `v-text-field` and `v-select`. */
export const LoadingState: Story = {
  name: 'Loading State',
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Fields — loading</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              label="Company name"
              loading
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-select
              :items="['Active', 'Inactive', 'Pending']"
              label="Status"
              loading="primary"
              hide-details
            />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

/** Searchable autocomplete with a query that matches nothing — Vuetify's default no-data row
 * renders in place of the list instead of an empty menu. */
export const EmptyState: Story = {
  name: 'Autocomplete — No Matches',
  parameters: { controls: { disable: true }, ...overlayDocs('320px') },
  render: () => ({
    setup() {
      const country = ref(null)
      return { country, manyCountryItems }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Autocomplete — search matches nothing</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-autocomplete
              v-model="country"
              :items="manyCountryItems"
              label="Country"
              placeholder="Search countries…"
              prepend-inner-icon="search"
              clearable
              hide-details
            />
          </v-col>
        </v-row>
      </div>
    `,
  }),
  // Typed, not preset: the autocomplete filters only on a search the user typed while it has
  // focus, and clears a preset one when it gets focus, so a preset query showed the whole list.
  play: async ({ canvasElement }) => {
    const input = canvasElement.querySelector<HTMLInputElement>('input')
    if (!input) return
    input.focus()
    await new Promise(resolve => setTimeout(resolve, 100))
    input.value = 'Wakanda'
    input.dispatchEvent(new Event('input', { bubbles: true }))
  },
}

/** Select and textarea with `error-messages` set — complements AllStates' text-field error case
 * with the same treatment on other field types. */
export const ErrorState: Story = {
  name: 'Error State',
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Fields — error</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-select
              :items="['Active', 'Inactive', 'Pending']"
              label="Status"
              error-messages="Select a status"
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-textarea
              label="Notes"
              rows="3"
              error-messages="Notes cannot be empty"
            />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

/**
 * Transient vs persistent helper text. A transient `hint` shows on focus — input-format
 * guidance. Anything the user needs before focusing (consequences, defaults, scope) is
 * `persistent-hint`.
 */
export const HelperText: Story = {
  name: 'Helper Text',
  render: () => ({
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Helper text — transient vs persistent</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              label="Send date"
              placeholder="2026-09-15"
              hint="YYYY-MM-DD"
            />
            <div class="text-caption text-medium-emphasis mt-2">Transient — focus the field to see the format hint.</div>
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              label="Reply-to address"
              placeholder="support@atlas.com"
              hint="Replies from contacts land here, not in the sending inbox."
              persistent-hint
            />
            <div class="text-caption text-medium-emphasis mt-2">Persistent — a consequence the user needs before focusing.</div>
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

/**
 * Editable / readonly / disabled must read as three distinct states. Readonly is the
 * opt-in `mp-field-readonly` class beside the `readonly` prop: secondary fill, subtle
 * hairline (never promotes to the focus border), value stays `--text-primary` — the
 * content is real, only editing is off. Disabled mutes the value too.
 */
export const Readonly: Story = {
  name: 'Readonly',
  render: () => ({
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Editable vs readonly vs disabled</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-text-field label="Editable" model-value="Atlas Outfitters" />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field label="Readonly" model-value="ACC-2000290" readonly class="mp-field-readonly" />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field label="Disabled" model-value="Inherited from plan" disabled />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

/**
 * Success validation is the opt-in `mp-field-success` class: 2px success border + green
 * message, with `append-inner-icon="circle-check"` as the trailing-check convention.
 * The label stays calm (like on error), and error always wins when both classes apply.
 */
export const SuccessValidation: Story = {
  name: 'Success Validation',
  render: () => ({
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Fields — success</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              label="Sending domain"
              model-value="mail.atlas.com"
              class="mp-field-success"
              append-inner-icon="circle-check"
              messages="Domain verified."
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              label="Error beats success"
              model-value="not-a-domain"
              class="mp-field-success"
              error-messages="Enter a valid domain."
            />
            <div class="text-caption text-medium-emphasis mt-2">Both classes applied — the error treatment wins.</div>
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

/**
 * The counter joins the messages voice (12px, muted). It only turns red when a validation
 * rule actually invalidates the field — Vuetify's counter doesn't self-invalidate, so a
 * `counter="N"` is always paired with a max-length rule.
 */
export const Counter: Story = {
  name: 'Counter',
  render: () => ({
    setup() {
      const maxRule = (v: string) => (v?.length ?? 0) <= 60 || 'Keep the subject under 60 characters.'
      return { maxRule }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Character counter</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              label="Subject line"
              model-value="Fall drop 02 — early access"
              counter="60"
              persistent-counter
              :rules="[maxRule]"
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <!-- eager: a rule only runs once the value changes, and this one starts over the limit. -->
            <v-text-field
              label="Subject line (over the limit)"
              model-value="Fall drop 02 — early access for VIP members plus free shipping this weekend only"
              counter="60"
              persistent-counter
              validate-on="eager"
              :rules="[maxRule]"
            />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

/**
 * Prefixes and suffixes are inline affixes — muted chrome beside the value, height-aligned
 * to the field ramp. There is deliberately no boxed-addon segment style.
 */
export const PrefixSuffix: Story = {
  name: 'Prefix & Suffix',
  render: () => ({
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Inline affixes</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-text-field label="Price" model-value="49.00" prefix="$" />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field label="URL handle" model-value="trail-shell-jacket" prefix="/" />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field label="Discount" model-value="15" suffix="%" />
          </v-col>
        </v-row>
      </div>
    `,
  }),
}

const DATE_LABEL = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

/** The single-date field, shared by `DateField` (closed) and `DateFieldOpen` (calendar open). */
function dateFieldStory(openOnLoad: boolean): Story['render'] {
  return () => ({
    setup() {
      // A fixed date, so the story looks the same on any day it is opened.
      const date = ref(new Date(2026, 8, 14))
      const menu = ref(openOnLoad)
      const label = computed(() => DATE_LABEL.format(date.value))
      // Picking a day closes the calendar; changing the month or year does not.
      function pick(value: Date) {
        date.value = value
        menu.value = false
      }
      return { date, menu, label, pick }
    },
    template: `
      <div>
        <h3 class="text-subtitle-1 font-weight-bold mb-4">Date field — one date from a calendar</h3>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-menu v-model="menu" :close-on-content-click="false">
              <template #activator="{ props: menuProps }">
                <v-text-field
                  v-bind="menuProps"
                  :model-value="label"
                  label="Send date"
                  readonly
                  append-inner-icon="calendar"
                />
              </template>
              <v-date-picker :model-value="date" show-adjacent-months @update:model-value="pick" />
            </v-menu>
          </v-col>
        </v-row>
      </div>
    `,
  })
}

/**
 * One date, picked from a calendar. This is the app's own composition (Analytics › eRFM report):
 * a `readonly` text field — static top label, `append-inner-icon="calendar"` — is the activator
 * of a `v-menu`, and the menu holds a `v-date-picker`. The field shows the formatted date
 * ("Sep 14, 2026"); the model stays a `Date`. The calendar panel takes its corner, border and
 * shadow from the shared menu rule (`component.menu.*`), like every other menu.
 *
 * There is no wrapper component. For a date range on a report, use `MpDateRangeSelect`.
 */
export const DateField: Story = {
  name: 'Date Field',
  parameters: { controls: { disable: true } },
  render: dateFieldStory(false),
}

/** The same field with its calendar open on load: month and year controls, the weekday row, the
 * month grid with the selected day filled, and the neighbouring months' days shown muted. */
export const DateFieldOpen: Story = {
  name: 'Date Field — Calendar Open',
  parameters: { controls: { disable: true }, ...overlayDocs('680px') },
  render: dateFieldStory(true),
}
