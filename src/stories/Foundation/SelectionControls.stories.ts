/**
 * Selection controls — how `v-checkbox`, `v-radio-group` and `v-switch` look in this app.
 *
 * There is no custom component. Each is a stock Vuetify control styled once, globally, by:
 *   • src/plugins/maropostTheme.ts → VCheckbox, VRadioGroup, VRadio and VSwitch defaults
 *     (comfortable density, primary colour, no reserved message height)
 *   • src/styles/settings-form.scss → "Selection controls" (label type and colour, the
 *     unchecked outline, the off switch's track, the focus ring)
 */
import type { Meta, StoryObj } from '@storybook/vue3'
import { liquidskyDocs } from '@/stories/storyTemplate'

const meta: Meta = {
  title: 'Foundations/Selection Controls',
  tags: ['autodocs', 'liquidsky'],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('foundations-selection-controls') + `
### Overview
Checkboxes, radio buttons and switches in this app are **stock Vuetify controls**: there is no
\`MpCheckbox\`, \`MpRadio\` or \`MpSwitch\`. Their look comes from the shared defaults in
\`src/plugins/maropostTheme.ts\` and the "Selection controls" rules in
\`src/styles/settings-form.scss\`. **Use them as they are; never restyle one locally.**

What the shared defaults give every control:
- Comfortable density: a 36px control with a 24px mark
- The primary colour when on
- A 14px label in the primary text colour, the same size as body text
- An unchecked outline on \`--border-default\` and an off switch track on \`--border-strong\`,
  so a control that is off still shows its shape
- A focus ring on keyboard focus

### Which one
| Control | Use it for |
|---|---|
| \`v-checkbox\` | Any number of independent options, or one thing to agree to |
| \`v-radio-group\` | Exactly one of a few options that are all worth showing |
| \`v-switch\` | A setting that is on or off and applies at once, with no Save |

### Usage
\`\`\`html
<v-checkbox v-model="notify" label="Email me when the export is ready" />

<v-radio-group v-model="limit" aria-label="Usage limit">
  <v-radio value="none" label="Unlimited uses" />
  <v-radio value="capped" label="Limit total uses" />
</v-radio-group>

<v-switch v-model="tracking" label="Track opens" />
\`\`\`

### 🟢 Do's
- **Do** give every control a \`label\`. A control with no visible label needs an \`aria-label\`.
- **Do** label a group with \`MpFormField\`, which renders the same label as a field and wires
  the group to it (Molecules › MpFormField).
- **Do** write the label as what happens when the control is on: "Track opens", not "Opens".

### 🔴 Don'ts
- **Don't** set \`color\`, \`density\` or \`hide-details\`: they are the defaults.
- **Don't** use a switch inside a form that has a Save button. A switch applies at once; in a
  form use a checkbox.
- **Don't** use a radio group for more than about five options. Use a select.
        `,
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof meta>

/** The three controls: checkbox for any number of options, radio group for one of a few, switch for a setting that applies at once. */
export const Variants: Story = {
  render: () => ({
    template: `
      <div class="d-flex flex-wrap ga-10 align-start">
        <div>
          <div class="text-caption text-medium-emphasis mb-2">v-checkbox</div>
          <v-checkbox label="Sends" :model-value="true" />
          <v-checkbox label="Bounces" />
          <v-checkbox label="Unsubscribes" :model-value="true" />
        </div>
        <div>
          <div class="text-caption text-medium-emphasis mb-2">v-radio-group</div>
          <v-radio-group model-value="none" aria-label="Usage limit">
            <v-radio value="none" label="Unlimited uses" />
            <v-radio value="capped" label="Limit total uses" />
            <v-radio value="once" label="One use per customer" />
          </v-radio-group>
        </div>
        <div>
          <div class="text-caption text-medium-emphasis mb-2">v-switch</div>
          <v-switch label="Track opens" :model-value="true" />
          <v-switch label="Track clicks" />
        </div>
      </div>
    `,
  }),
}

/**
 * Off, on, the checkbox's "some of them" mark, disabled and error. A disabled control keeps its
 * shape and fades with its label. An error turns the control red and puts the message under it;
 * the label keeps its colour.
 */
export const States: Story = {
  render: () => ({
    template: `
      <div class="d-flex flex-wrap ga-10 align-start">
        <div>
          <div class="text-caption text-medium-emphasis mb-2">v-checkbox</div>
          <v-checkbox label="Off" />
          <v-checkbox label="On" :model-value="true" />
          <v-checkbox label="Some of them" indeterminate />
          <v-checkbox label="Disabled, off" disabled />
          <v-checkbox label="Disabled, on" :model-value="true" disabled />
          <v-checkbox label="I accept the terms" error :error-messages="['Accept the terms to continue.']" />
        </div>
        <div>
          <div class="text-caption text-medium-emphasis mb-2">v-radio-group</div>
          <div class="d-flex flex-column ga-4">
            <v-radio-group model-value="on" aria-label="Radio states">
              <v-radio value="off" label="Off" />
              <v-radio value="on" label="On" />
            </v-radio-group>
            <v-radio-group model-value="on" disabled aria-label="A disabled radio group">
              <v-radio value="off" label="Disabled, off" />
              <v-radio value="on" label="Disabled, on" />
            </v-radio-group>
            <v-radio-group aria-label="A radio group with an error" error :error-messages="['Choose a plan to continue.']">
              <v-radio value="monthly" label="Monthly" />
              <v-radio value="annual" label="Annual" />
            </v-radio-group>
          </div>
        </div>
        <div>
          <div class="text-caption text-medium-emphasis mb-2">v-switch</div>
          <v-switch label="Off" />
          <v-switch label="On" :model-value="true" />
          <v-switch label="Disabled, off" disabled />
          <v-switch label="Disabled, on" :model-value="true" disabled />
        </div>
      </div>
    `,
  }),
}
