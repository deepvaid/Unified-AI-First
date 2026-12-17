<script setup lang="ts">
// Email Templates — live …/settings/email-templates (docs/current-app/specs/store-admin.md): the emails the
// store sends, in live's order and words, each with live's row menu. What the menu opens was not seen.
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurPage from '../../../../../../kit/CurPage.vue'
import CurTable from '../../../../../../kit/CurTable.vue'
import { useStorePage } from '../../../../../../kit/useStorePage'

const { at } = useStorePage()
const EVENTS = ([
  ['Return Instructions', 'Sent to the customer with return / RMA instructions and related return message updates.'],
  ['Account Activation', 'Sent when a guest / non-registered customer is prompted to activate their account.'],
  ['Abandoned Cart', 'Reminds the customer that items were left in their cart.'],
  ['Reset Password', 'Sent when the customer requests a password reset from the storefront.'],
  ['Order Confirmation', 'Sent to the customer when an order is confirmed, including after checkout, when a draft order is marked paid, or when a POS receipt is emailed.'],
  ['Order Tracking / Dispatch', 'Sent to the customer with shipping and tracking details when a fulfillment is marked shipped (unless notifications are suppressed).'],
  ['Return Confirmation', 'Confirms that the customer’s return has been received.'],
  ['Gift Card', 'Sent to the gift card recipient when a gift card is created or the email is resent.'],
  ['Gift Card Redemption', 'Notifies the gift card recipient when the card is partially or fully redeemed.'],
  ['Gift Card Refund', 'Notifies the gift card recipient when a refund is issued to a gift card.'],
  ['Password Changed', 'Notifies the customer that their password was successfully changed.'],
] as const).map(([name, text]) => ({ id: name, name, text }))
const headers = [
  { title: 'Notification Event Name', key: 'name', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="Email Templates" subtitle="Configure Email Templates and their Content" eyebrow="Store Settings · Email Templates" :back-to="at('settings')">
    <CurTable :headers="headers" :items="EVENTS" title="All email templates" :items-per-page="25">
      <template #item.name="{ item }">
        <div class="py-1">
          <div class="font-weight-medium">{{ item.name }}</div>
          <div class="text-body-2 text-medium-emphasis">{{ item.text }}</div>
        </div>
      </template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Template actions" :itemLabel="item.name">
            <MpMenuItem title="Change Campaign" icon="arrow-left-right" />
            <MpMenuItem title="Edit Campaign" icon="mail-check" />
            <MpMenuItem title="Edit Template" icon="pencil" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>
