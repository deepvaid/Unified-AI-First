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
const [gym, , , , clinic, spa] = vitahealTradeApplications(TODAY) as [TradeApplication, TradeApplication, TradeApplication, TradeApplication, TradeApplication, TradeApplication]
const withdrawn = withdraw(gym, `${TODAY}T09:00:00Z`)
const reasonShared = reject(reopen(spa, 'Maja Lindqvist', '2026-12-01T09:00:00Z'), {
  reason: 'Outside the area we deliver to',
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
A shopper's business account application on a store, on their account page (\`/account\`), under
"Business account", and on the application's own page (\`/trade/applications/:id\`), the link an
applicant keeps. It shows the business, the application's number, the day it was sent, where it
stands, and what the shopper can do next. The store and the applicant talk
by email, so nothing either wrote is shown here. Shown on Vitaheal (demo), with the store's own seeded applications.

| The application | The shopper reads | They can |
|---|---|---|
| Pending | **In review**, and how many working days the store usually takes | Withdraw it |
| Approved | **Approved**: trade prices are on, and the store's minimum order | Open Quick order |
| Approved, then revoked | **Closed**: trade prices are off | Apply again, when the store's rule allows |
| Rejected | **Not approved**; the reason only when the store shared it | Apply again, or the day it opens |
| Withdrawn | **Withdrawn** | Apply again |

### Behaviour
- The status is always an **icon and the words**, never the colour alone.
- **Withdraw** asks once more before it happens; the keyboard moves to the question and back.
- Emits \`withdraw\`; the page saves it (\`useTradeAccounts\`) and says what happened.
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

/** Someone with the link who is not signed in as the applicant: where it stands, and nothing to do. */
export const Summary: Story = {
  args: { application: gym, summary: true },
}

/** Withdraw asks once more before it happens. */
export const WithdrawAsked: Story = {
  play: async ({ canvasElement }) => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    canvasElement.querySelector<HTMLButtonElement>('.sf-trade__link')?.click()
  },
}

/** Approved: trade prices are on, with the store's minimum order and Quick order. */
export const Approved: Story = {
  args: { application: clinic, discountPct: VITAHEAL_TRADE_DISCOUNT_PCT },
}

/** Not approved, and the store kept its reason to itself. The store lets them apply again right away. */
export const NotApproved: Story = {
  args: { application: spa },
}

/** Not approved, with the reason the store chose to share. This store waits 30 days, so it says when applying opens again. */
export const NotApprovedReasonShared: Story = {
  args: { application: reasonShared, settings: { ...VITAHEAL_TRADE_SETTINGS, reapply: { when: 'after-days', days: 30 } } },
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
