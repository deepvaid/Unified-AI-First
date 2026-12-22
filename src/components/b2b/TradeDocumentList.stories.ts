import type { Meta, StoryObj } from '@storybook/vue3'
import TradeDocumentList from './TradeDocumentList.vue'
import { constrain } from '@/stories/decorators'
import { sampleDocument } from '@/b2b/applications'

const certificate = sampleDocument('ta-1004', 'resale-certificate', 'FRSM-Colorado-sales-tax-license.pdf', 531_700, '2026-11-17T11:15:00Z')

const meta = {
  title: 'Product/B2B/TradeDocumentList',
  component: TradeDocumentList,
  tags: ['autodocs'],
  decorators: [constrain('section')],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
The documents a business sent with its **business account application** (a resale or tax-exemption
certificate, a business licence), on the application's page and on the company's page. Each row is an
\`MpListRow\`: what the document is, then the file's name, type, size and when it was sent.

The prototype keeps what a file was, never its bytes (\`src/b2b/applications.ts\`). A seeded document
opens the app's sample file, and a file chosen in this tab opens from memory; any other row says that
only the name and size are kept and has no View button.
        `,
      },
    },
  },
  args: {
    items: [{ document: certificate, url: certificate.sample }],
  },
} satisfies Meta<typeof TradeDocumentList>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A company's page: each document with the buyer who sent it. */
export const WithSender: Story = {
  args: {
    items: [
      { document: certificate, sentBy: 'Hannah Whitfield', url: certificate.sample },
      { document: { ...certificate, id: 'ta-1006-licence', kind: 'business-licence', name: 'boulder-clinic-licence.png', type: 'image/png', size: 1_258_291 }, sentBy: 'Owen Castillo', url: certificate.sample },
    ],
  },
}

/** Sent from another tab: only what the file was is kept, so there is nothing to open. */
export const FileNotKept: Story = {
  args: {
    items: [{ document: { ...certificate, id: 'doc-new', name: 'summit-yoga-resale.pdf', size: 204_800, sample: undefined } }],
  },
}

/** A store that asks for no documents, or an applicant who sent none. */
export const None: Story = {
  args: { items: [] },
}
