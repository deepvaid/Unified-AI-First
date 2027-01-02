import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import type { AccountRights } from '@/partners/access'
import { noRights } from '@/partners/access'
import { constrain } from '@/stories/decorators'
import AccountRightsField from './AccountRightsField.vue'

const ASKED: AccountRights = { ...noRights(), store: 'view', contacts: 'edit', marketing: 'edit', reports: 'view' }

const meta = {
  title: 'Product/Partners/AccountRightsField',
  component: AccountRightsField,
  tags: ['autodocs'],
  decorators: [constrain('dialog')],
  args: { modelValue: ASKED, label: 'What you need' },
  render: (args) => ({
    components: { AccountRightsField },
    setup: () => ({ args, rights: ref(args.modelValue) }),
    template: '<AccountRightsField v-bind="args" v-model="rights" />',
  }),
  parameters: {
    docs: {
      description: {
        component: `
## Overview
What a partner can do in a merchant's account, part by part: nothing, view, or view and edit. The partner asks with it, the
merchant answers with it, and both read it afterwards.

Give \`asked\` where somebody else decides: a part that differs then says what was asked for. \`readonly\` lists only the parts
there is something to say about. \`heading\` is for a record with several parts; in a form the label reads as a field's.
`,
      },
    },
  },
} satisfies Meta<typeof AccountRightsField>

export default meta
type Story = StoryObj<typeof meta>

/** In the partner's request. */
export const Default: Story = { args: { required: true } }

/** The merchant gives less than was asked for. */
export const TheMerchantDecides: Story = { args: { label: 'What they can do', heading: true, modelValue: { ...ASKED, contacts: 'view', store: 'none' }, asked: ASKED } }

/** Nothing is chosen: that is not a request. */
export const NothingChosen: Story = { args: { modelValue: noRights(), required: true, error: 'Choose at least one thing you need.' } }

/** As the partner reads the answer. */
export const ToRead: Story = { args: { label: 'What you can do', heading: true, readonly: true, reader: 'partner', modelValue: { ...ASKED, contacts: 'view', store: 'none' }, asked: ASKED } }
