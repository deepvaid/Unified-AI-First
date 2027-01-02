import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { constrain } from '@/stories/decorators'
import type { ApplicationDocument } from '@/b2b/applications'
import { exemptionProblems, factsToFind } from '@/b2b/tax'
import TaxExemptionFields from './TaxExemptionFields.vue'
import type { TaxExemptionForm } from './TaxExemptionFields.vue'

const sent: ApplicationDocument = { id: 'doc-1', kind: 'resale-certificate', name: 'resale-certificate-2026.pdf', size: 298400, type: 'application/pdf', addedAt: '2027-01-01T16:10:00Z' }
const blank: TaxExemptionForm = { certificate: sent, reason: 'resale', number: '', checked: false }

const meta = {
  title: 'Product/B2B/TaxExemptionFields',
  component: TaxExemptionFields,
  tags: ['autodocs'],
  decorators: [constrain('dialog')],
  parameters: {
    docs: {
      description: {
        component: `### Overview
The certificate that lets a company buy without tax, and what has to be on it.

**Use when:** staff approve a business on a store that charges tax, or decide on the company's page (\`TaxExemptionDrawer\`).

**How it behaves:** it starts with the newest certificate the company sent. Another file can take its place, and then has to be looked at again. Nothing is decided here: the page saves it, and passes \`exemptionProblems\` from \`src/b2b/tax.ts\` as \`errors\`.`,
      },
    },
  },
  args: {
    modelValue: blank, sent,
    facts: factsToFind('Vargas Auto Repair LLC', '86-5550147', { line1: '3410 East Speedway Boulevard', city: 'Tucson', region: 'AZ', postalCode: '85716', country: 'United States' }),
    urlOf: (one: ApplicationDocument) => (one.id === sent.id ? '/storefront/trade-docs/sample-resale-certificate.pdf' : undefined),
    makeDocument: (file: File): ApplicationDocument => ({ id: 'doc-new', kind: 'resale-certificate', name: file.name, size: file.size, type: file.type, addedAt: '2027-01-02T09:00:00Z' }),
  },
  render: (args) => ({
    components: { TaxExemptionFields },
    setup: () => ({ args, form: ref(args.modelValue) }),
    template: '<TaxExemptionFields v-bind="args" v-model="form" />',
  }),
} satisfies Meta<typeof TaxExemptionFields>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
/** The company sent none: staff add the one they got by email. */
export const NothingSent: Story = { args: { sent: undefined, modelValue: { ...blank, certificate: undefined } } }
/** Saved without a certificate, and without looking. */
export const Missing: Story = { args: { sent: undefined, modelValue: { ...blank, certificate: undefined }, errors: exemptionProblems({ certificate: undefined, checked: false }) } }
/** A file somebody added in another tab: only what it was is kept. */
export const FileNotKept: Story = { args: { modelValue: { certificate: { ...sent, id: 'doc-2', name: 'certificate-by-email.pdf' }, reason: 'nonprofit', number: 'NP-2208', checked: true } } }
