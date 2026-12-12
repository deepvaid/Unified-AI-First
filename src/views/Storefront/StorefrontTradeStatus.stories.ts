import type { Meta, StoryObj } from '@storybook/vue3'
import { reject, reopen, revoke, withdraw } from '@/b2b/applications'
import type { TradeApplication } from '@/b2b/applications'
import { constrain, isolateStorage } from '@/stories/decorators'
import { VITAHEAL_TRADE_DISCOUNT_PCT, VITAHEAL_TRADE_SETTINGS, vitahealTradeApplications } from '@/storefront/vitahealDemo'
import StorefrontTradeStatus from './StorefrontTradeStatus.vue'
import { withStorefront } from './sections/storyContext'

// Vitaheal (demo)'s own seeded applications on a fixed day, and three more states made
// from them with the rules themselves (src/b2b/applications.ts), so each reads as it would
// after the merchant or the applicant acted.
const TODAY = '2026-12-06'
const [gym, , , shop, clinic, spa] = vitahealTradeApplications(TODAY) as [TradeApplication, TradeApplication, TradeApplication, TradeApplication, TradeApplication, TradeApplication]
const withdrawn = withdraw(gym, `${TODAY}T09:00:00Z`)
const reasonShared = reject(reopen(spa, 'Maja Lindqvist', '2026-12-01T09:00:00Z'), {
  reason: 'Outside the area we deliver to',
  message: 'Thank you for applying. We don’t deliver to your area yet.',
  shareReason: true,
}, 'Maja Lindqvist', '2026-12-02T10:30:00Z')
const closed = revoke(clinic, 'No orders in twelve months', 'Maja Lindqvist', '2026-12-03T14:00:00Z')

const meta = {
  title: 'Product/Storefront/StorefrontTradeStatus',
  component: StorefrontTradeStatus,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
A shopper's trade account application on a store, on their account page (\`/account\`), under
"Trade account", and on the application's own page (\`/trade/applications/:id\`), the link an
applicant keeps. It shows the business, the application's number, the day it was sent, where it
stands, and what the shopper can do next. There are no emails yet, so this is where an applicant reads the
outcome. Shown on Vitaheal (demo), with the store's own seeded applications.

| The application | The shopper reads | They can |
|---|---|---|
| Pending | **In review**, and how many working days the store usually takes | Withdraw it |
| Info requested | **More information needed**: the store's question | Reply, send a new document, or withdraw it |
| Approved | **Approved**: trade prices are on, and the store's minimum order | Open Quick order |
| Approved, then revoked | **Closed**: trade prices are off | Apply again, when the store's rule allows |
| Rejected | **Not approved**: the store's message; its reason only when the store shared it | Apply again, or the day it opens |
| Withdrawn | **Withdrawn** | Apply again |

### Behaviour
- The status is always an **icon and the words**, never the colour alone.
- **Withdraw** asks once more before it happens; the keyboard moves to the question and back.
- **Reply** needs some text or a file: an empty reply is said under the box, which keeps the
  keyboard. On a store that asks for documents the reply also takes a new file of each kind
  (\`StorefrontFileField\`), which takes the place of the one sent before.
- Emits \`reply\` with the text and the files, and \`withdraw\`; the page saves them
  (\`useTradeAccounts\`) and says what happened.
- \`summary\` is for someone who is not signed in as the applicant: the number, the status and
  the dates only. \`linked\` makes the number a link to the application's own page.
- "Apply again" follows the store's re-apply rule (\`canReapply\`, \`reapplyFrom\`) and only shows
  while the store takes applications.

The rules are in \`src/b2b/applications.ts\`. Out of system on purpose (P4-8): it draws with the
store's theme variables, not Marobase tokens.
        `,
      },
    },
  },
  decorators: [constrain('wide'), withStorefront({ channelId: 'vitaheal-demo' }), isolateStorage],
  args: { application: gym, settings: VITAHEAL_TRADE_SETTINGS, today: TODAY, discountPct: 0 },
} satisfies Meta<typeof StorefrontTradeStatus>

export default meta
type Story = StoryObj<typeof meta>

/** Sent yesterday, waiting on the store. */
export const Default: Story = {}

/** The store asked a question: the shopper answers it here. */
export const InfoRequested: Story = {
  args: { application: shop },
}

/** Someone with the link who is not signed in as the applicant: where it stands, and nothing either side wrote. */
export const Summary: Story = {
  args: { application: shop, summary: true },
}

/** Sending an empty reply: said under the box, which keeps the keyboard. */
export const ReplyMissing: Story = {
  args: { application: shop },
  play: async ({ canvasElement }) => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    canvasElement.querySelector<HTMLButtonElement>('.sf-trade__ask button[type="submit"]')?.click()
  },
}

/** Withdraw asks once more before it happens. */
export const WithdrawAsked: Story = {
  play: async ({ canvasElement }) => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    canvasElement.querySelector<HTMLButtonElement>('.sf-trade__link')?.click()
  },
}

/** Approved: trade prices are on, with the store's minimum order, the store's welcome and Quick order. */
export const Approved: Story = {
  args: { application: clinic, discountPct: VITAHEAL_TRADE_DISCOUNT_PCT },
}

/** Not approved, and the store kept its reason to itself: only its message shows. The store lets them apply again after 30 days. */
export const NotApproved: Story = {
  args: { application: spa },
}

/** Not approved, with the reason the store chose to share. Still inside the 30 days, so it says when applying opens again. */
export const NotApprovedReasonShared: Story = {
  args: { application: reasonShared },
}

/** A store where only staff reopen an application: nothing to press, so it says who to ask. */
export const NotApprovedStaffReopen: Story = {
  args: { application: spa, settings: { ...VITAHEAL_TRADE_SETTINGS, reapply: { when: 'staff', days: 30 } } },
}

/** The shopper withdrew it, and may apply again. */
export const Withdrawn: Story = {
  args: { application: withdrawn },
}

/** An approved buyer whose trade access the store took back: trade prices are off. */
export const Closed: Story = {
  args: { application: closed },
}

/** On a theme with the sections drawing (Northfold): the theme's heading type, and the status on its quiet surface. */
export const SectionsDrawing: Story = {
  args: { application: clinic, discountPct: VITAHEAL_TRADE_DISCOUNT_PCT },
  decorators: [withStorefront()],
}
