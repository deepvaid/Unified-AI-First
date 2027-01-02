import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import type { ApplicationDocument } from '@/b2b/applications'
import type { TaxDecision } from '@/b2b/tax'
import CompanyTaxCard from './CompanyTaxCard.vue'

const certificate: ApplicationDocument = { id: 'doc-1', kind: 'resale-certificate', name: 'tire-and-brake-resale-certificate.pdf', size: 455200, type: 'application/pdf', addedAt: '2026-12-07T10:30:00Z' }
const newer: ApplicationDocument = { ...certificate, id: 'doc-2', name: 'resale-certificate-2027.pdf', addedAt: '2027-01-02T09:00:00Z' }
const exempt: TaxDecision = { exempt: true, certificate, reason: 'resale', number: '25-118406', by: 'Dana Whitlock', at: '2026-12-09T08:45:00Z' }

const meta = {
  title: 'Product/B2B/CompanyTaxCard',
  component: CompanyTaxCard,
  tags: ['autodocs'],
  decorators: [constrain('panel')],
  parameters: {
    docs: {
      description: {
        component: `### Overview
Whether a company pays the store's tax, and the certificate that says it need not.

**Use when:** on a company's page, where the store charges tax.

**How it behaves:** the rules are in \`src/b2b/tax.ts\`. A certificate the company sent does nothing until staff check it: the card asks for that, and \`review\` opens \`TaxExemptionDrawer\`. A shop of a bigger business only shows what was decided for the business.`,
      },
    },
  },
  args: { tax: { label: 'Sales tax', ratePct: 7.5 }, decision: exempt, sent: [certificate], urlOf: () => '/storefront/trade-docs/sample-resale-certificate.pdf' },
} satisfies Meta<typeof CompanyTaxCard>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
/** It sent a certificate that nobody has looked at, so it pays tax. */
export const CertificateToCheck: Story = { args: { decision: undefined } }
/** It has no certificate. */
export const PaysTax: Story = { args: { decision: undefined, sent: [] } }
/** Staff looked at its certificate and did not accept it, or went back to charging. */
export const ChargedAgain: Story = { args: { decision: { ...exempt, exempt: false } } }
/** The one on file still counts while the new one waits. */
export const NewerCertificate: Story = { args: { sent: [certificate, newer] } }
/** On a shop's page. */
export const ShopOfABusiness: Story = { args: { partOf: 'Northside Tire & Brake' } }
