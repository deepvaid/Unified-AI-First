import type { Meta, StoryObj } from '@storybook/vue3'
import { DOCUMENT_ACCEPT } from '@/b2b/applications'
import StorefrontFileField from './StorefrontFileField.vue'
import { vitahealFrame } from './product/productStoryFixtures'

const meta = {
  title: 'Product/Storefront/StorefrontFileField',
  component: StorefrontFileField,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
A file to attach, in a store's own controls: the documents a trade account application asks for
(\`/trade/apply\`), and a new one sent with a reply to the store's question
(\`StorefrontTradeStatus\`). Shown on Vitaheal's theme.

### Behaviour
- Until a file is chosen it is the browser's own file input, so the keyboard, a screen reader and
  drag and drop work as they do everywhere.
- Once chosen it shows the file's **name and size** with **Remove**. The keyboard moves to Remove
  after choosing, and back to the input after removing.
- The page that uses it keeps the file and decides what is wrong with it: a file that is not a PDF,
  JPG or PNG, or is over 10 MB, is said under the field (\`documentProblem\` in
  src/b2b/applications.ts).
- Emits \`pick\` with the file and \`remove\`.

Out of system on purpose (P4-8): it draws with the store's theme variables, not Marobase tokens.
        `,
      },
    },
  },
  decorators: [vitahealFrame('480px')],
  args: {
    id: 'story-file',
    label: 'Resale or tax-exemption certificate',
    chosen: null,
    accept: DOCUMENT_ACCEPT,
    hint: 'A PDF, JPG or PNG of 10 MB or less.',
  },
} satisfies Meta<typeof StorefrontFileField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A file was chosen: its name and size, with Remove. */
export const Chosen: Story = {
  args: { chosen: { name: 'summit-yoga-resale-certificate.pdf', size: '200 KB' } },
}

/** The form was sent without a document the store insists on. */
export const Missing: Story = {
  args: { error: 'Attach your resale or tax-exemption certificate.' },
}

/** A file that cannot be sent says so as soon as it is chosen. */
export const WrongType: Story = {
  args: { chosen: { name: 'certificate.docx', size: '84 KB' }, error: 'Choose a PDF, JPG or PNG file.' },
}
