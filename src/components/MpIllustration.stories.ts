import type { Meta, StoryObj } from '@storybook/vue3'
import MpIllustration, { type IllustrationName } from './MpIllustration.vue'
import { grid, liquidskyDocs } from '@/stories/storyTemplate'

const names: IllustrationName[] = [
  'start-here',
  'empty-orders',
  'empty-products',
  'empty-contacts',
  'empty-campaigns',
  'empty-content',
  'empty-messages',
  'empty-payments',
  'empty-reports',
  'empty-generic',
  'connect',
  'no-results',
  'not-found',
  'no-access',
  'error',
  'no-matches',
  'widget-missing',
  'small-screen',
  'build-chart',
  'ask-davinci',
  'more-for-less',
]

const meta = {
  title: 'Atoms/MpIllustration',
  component: MpIllustration,
  tags: ['autodocs', 'liquidsky'],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('atoms-mpillustration') + `
### Overview
The drawings for a surface with nothing on it yet, a page that is not there and a page that failed.
One recognisable object each, built from flat paper-like planes lit from the top left, on a soft
ground shadow, inside the ring of fine dots that is Da Vinci's mark. The accent is the only strong
colour, with one warm tint at most. No faces, no text, nothing moves.

A drawing never names a colour. It paints with the component's own set (\`--il-paper\`, \`--il-soft\`,
\`--il-mid\`, \`--il-accent\`, \`--il-deep\`, \`--il-tint\`, \`--il-line\`, \`--il-edge\`, \`--il-shade\`,
\`--il-side\`, \`--il-shine\`), which resolves to the theme's tokens, so one file is right in light and dark.

### Which one
- First-run list: \`empty-*\` for its subject, \`empty-generic\` when none fits.
- Not set up yet: \`start-here\`, or \`connect\` when an account or a store has to be linked.
- A record or page that does not exist: \`not-found\`. A page that failed to load: \`error\`.
- Not in the plan, or not for this person: \`no-access\`.
- The widget builder's own, one story told four ways with a dotted outline for what is not there:
  \`no-matches\` (the filters leave nothing), \`widget-missing\`, \`small-screen\`, and \`build-chart\` on "Build your own".
- \`ask-davinci\` beside it on "Create with Da Vinci": the same chart, said instead of drawn.
- \`more-for-less\` in a price list, where no product has prices by quantity yet.
- A search or a filter with no matches keeps its icon. \`no-results\` is for a whole page about a search; no page shows it today.

### Usage
\`\`\`html
<MpIllustration name="empty-orders" size="md" />
\`\`\`

Pair with \`MpEmptyState\` in place of (or above) the standard icon for a first-use surface. The
illustration is \`aria-hidden\` — meaning lives in the surrounding title and description.
        `,
      },
    },
  },
  argTypes: {
    name: { control: 'select', options: names, description: 'Which illustration to render.' },
    size: {
      control: 'inline-radio',
      options: ['sm', 'md', 'lg'],
      description: 'Rendered width on `component.illustration.size` — sm 120 / md 160 / lg 180. Height follows the 4:3 viewBox.',
    },
  },
} satisfies Meta<typeof MpIllustration>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { name: 'empty-orders', size: 'md' },
}

/** Every illustration in the set. */
export const Variants: Story = {
  args: { name: 'no-results' },
  render: grid({ MpIllustration }, names.map((name) => ({ label: name, args: { name } }))),
}

/** The width ramp. `lg` is what a prominent `MpEmptyState` shows. */
export const Sizes: Story = {
  args: { name: 'empty-orders' },
  render: grid({ MpIllustration }, [
    { label: 'size="sm"', args: { size: 'sm' } },
    { label: 'size="md"', args: { size: 'md' } },
    { label: 'size="lg"', args: { size: 'lg' } },
  ]),
}

/** Without the ring of dots, for a picture that stands beside others on a card. */
export const Plain: Story = {
  args: { name: 'build-chart', plain: true },
  render: grid({ MpIllustration }, (['ask-davinci', 'build-chart'] as const).map((name) => ({ label: name, args: { name, plain: true } }))),
}
