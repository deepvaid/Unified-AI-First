import type { Meta, StoryObj } from '@storybook/vue3'
import type { FlowNode } from '@/stores/journeyFlowData'
import { dataJourneyTemplates, instantiateTemplate } from '@/stores/journeyFlowData'
import JourneyMiniPreview from './JourneyMiniPreview.vue'
import { measure } from '@/stories/decorators'

/** First `count` nodes of a flow with the tail edge cleared → a pure linear run. */
function linearSlice(nodes: FlowNode[], count: number): FlowNode[] {
  const sliced = nodes.slice(0, count).map((n) => ({ ...n, children: [...n.children] }))
  const last = sliced[sliced.length - 1]
  if (last) last.children = []
  return sliced
}

const LINEAR_NODES = linearSlice(instantiateTemplate('abandoned-cart', 0), 4)
const BRANCHED_NODES = instantiateTemplate('re-engagement', 0)
const NESTED_NODES = instantiateTemplate('lapsed-buyer', 0)
const DATA_NODES = dataJourneyTemplates[0]!.nodes

const meta = {
  title: 'Product/Marketing/Journeys/JourneyMiniPreview',
  component: JourneyMiniPreview,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
\`JourneyMiniPreview\` is the read-only thumbnail of a journey graph — category-tinted pills
joined by hairline connectors, with branch columns that mirror the full canvas (rejoin, dead-end,
or empty "·"). It is used inside template pickers (\`CreateJourney\`, \`DataJourneys\`), typically
in an \`MpOptionCard\` media slot.

Pass a flat \`nodes\` array at the root; the component builds its own segments (the \`segments\`
prop exists for its internal branch recursion only).
        `,
      },
    },
  },
  argTypes: {
    nodes: {
      control: false,
      description: '`FlowNode[]` — raw journey nodes. The preview groups them into segments itself, so pass this when you have the flat list.',
    },
    segments: {
      control: false,
      description: '`FlowSegment[]` — pre-grouped segments. Takes precedence over `nodes`; pass this when the caller has already built them.',
    },
  },
  args: {
    nodes: LINEAR_NODES,
  },
  // The template picker's preview well. Centred with auto margins, not justify-content, so a
  // graph wider than the well scrolls from its left edge instead of losing it.
  render: (args, { parameters }) => ({
    components: { JourneyMiniPreview },
    setup: () => ({ args }),
    template: `
      <div class="bg-background border rounded-lg pa-4 d-flex" style="width: ${parameters.frameWidth ?? measure.narrow}; overflow-x: auto;">
        <JourneyMiniPreview :nodes="args.nodes" class="mx-auto" />
      </div>
    `,
  }),
} satisfies Meta<typeof JourneyMiniPreview>

export default meta
type Story = StoryObj<typeof meta>


/** A straight trigger → delay → email → delay run. */
export const Default: Story = {}

/** Every journey shape the preview can lay out. */
export const Variants: Story = {
  render: () => ({
    components: { JourneyMiniPreview },
    setup: () => ({ linear: LINEAR_NODES, branched: BRANCHED_NODES }),
    template: `
      <div class="d-flex ga-8 align-start flex-wrap">
        <div>
          <div class="text-caption text-medium-emphasis mb-2">linear</div>
          <JourneyMiniPreview :nodes="linear" />
        </div>
        <div>
          <div class="text-caption text-medium-emphasis mb-2">branched</div>
          <JourneyMiniPreview :nodes="branched" />
        </div>
      </div>
    `,
  }),
  args: {} as never,
}

/** Step count is the size axis — the preview scales its nodes to fit rather than scrolling. */
export const Sizes: Story = {
  render: () => ({
    components: { JourneyMiniPreview },
    setup: () => ({ linear: LINEAR_NODES, short: LINEAR_NODES.slice(0, 2) }),
    template: `
      <div class="d-flex ga-8 align-start flex-wrap">
        <div>
          <div class="text-caption text-medium-emphasis mb-2">first two steps</div>
          <JourneyMiniPreview :nodes="short" />
        </div>
        <div>
          <div class="text-caption text-medium-emphasis mb-2">full journey</div>
          <JourneyMiniPreview :nodes="linear" />
        </div>
      </div>
    `,
  }),
  args: {} as never,
}

/** Email Re-engagement: a five-way percent split that rejoins, then YES/NO filters whose YES branches end. In the template dialog's well (its large width). */
export const Branched: Story = {
  args: { nodes: BRANCHED_NODES },
  parameters: { frameWidth: measure.wide },
}

/** Lapsed Buyer: a YES/NO filter nested in each NO branch, four deep. In the template dialog's well (its large width). */
export const NestedSplit: Story = {
  args: { nodes: NESTED_NODES },
  parameters: { frameWidth: measure.wide },
}

/** A data-journey template (Salesforce Lead Sync) — same pills, data palette icons. */
export const DataJourney: Story = {
  args: { nodes: DATA_NODES },
}
