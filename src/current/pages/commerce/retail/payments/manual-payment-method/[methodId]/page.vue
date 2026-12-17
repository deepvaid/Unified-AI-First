<script setup lang="ts">
// Manual Payment Method (edit) — live /commerce/:accountId/retail/payments/manual-payment-method/:id
// (docs/current-app/specs/retail-payment-method-edit.md). The New form, filled from the Manual Payments
// list's sample row, in one form card; eyebrow carries the record number, the back link goes to Manual
// Payments, button is Update. Nothing is stored.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpRichTextArea from '@/components/MpRichTextArea.vue'
import CurPage from '../../../../../../kit/CurPage.vue'
import { cur } from '../../../../../../paths'
import { CONTACT_LISTS, manualMethods, METHOD_STATUSES, PAYMENT_TYPES, SALES_CHANNEL_QUERY } from '../../data'

const route = useRoute()
const manualTabPath = cur(`/commerce/${String(route.params.accountId)}/retail/payments?${SALES_CHANNEL_QUERY}&tab=manual`)

// The record comes from the list's sample rows; an unknown id falls back to the first.
const method = manualMethods.find((m) => String(m.id) === String(route.params.methodId)) ?? manualMethods[0]!

const paymentType = ref<string | null>(method.type)
const status = ref(method.status)
const displayName = ref(method.name)
const checkoutDescription = ref('<p>Pay by bank transfer and send us the receipt. Your order ships once the payment clears.</p>')
const instructions = ref('<p>Transfer the total to the account below and quote your order number as the reference.</p>')
const bankName = ref('Harbour Savings Bank')
const accountName = ref('Scooter Village Pty Ltd')
const branchCode = ref('062-000')
const accountNumber = ref('12345678')
const surcharge = ref('10.00')
const minSpend = ref('100.00')
const maxSpend = ref('20000.00')
const contactLists = ref<string[]>(method.contactList ? [method.contactList] : [])
</script>

<template>
  <CurPage title="Manual Payment Method" :eyebrow="`Retail · Payments · #${method.id}`" :back-to="manualTabPath">
    <template #actions>
      <v-btn variant="outlined" :to="manualTabPath">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :to="manualTabPath">Update</v-btn>
    </template>

    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <MpFormSection title="Type and Status">
        <MpFormGrid :cols="2">
          <v-select v-model="paymentType" :items="PAYMENT_TYPES" label="Payment Type *" />
          <v-select v-model="status" :items="METHOD_STATUSES" label="Status" />
        </MpFormGrid>
      </MpFormSection>

      <MpFormSection
        title="Checkout Page"
        description="The input fields in this section appears to end customers when they select this payment method on checkout."
      >
        <MpFormGrid :cols="2">
          <v-text-field v-model="displayName" label="Payment Method Display Name *" />
          <MpRichTextArea v-model="checkoutDescription" label="Checkout Description" required class="mp-form-grid__full" />
        </MpFormGrid>
      </MpFormSection>

      <MpFormSection
        title="Order Confirmation Page"
        description="These configurations are applied on the order confirmation page where you can review your order and enter your payment details."
      >
        <MpRichTextArea v-model="instructions" label="Payment & Order Instructions" required />
      </MpFormSection>

      <MpFormSection title="Merchant Payment Details" description="The customer should make the payment to the following account details.">
        <!-- Live's (i) marks were not opened: each keeps its look, inside its field so the boxes line up. -->
        <div class="cur-row-4">
          <v-text-field v-model="bankName" label="Name of Bank" append-inner-icon="info" />
          <v-text-field v-model="accountName" label="Bank Account Name" append-inner-icon="info" />
          <v-text-field v-model="branchCode" label="Branch Code" append-inner-icon="info" />
          <v-text-field v-model="accountNumber" label="Bank Account Number" append-inner-icon="info" />
          <v-text-field v-model="surcharge" label="Surcharge" suffix="%" />
          <v-text-field v-model="minSpend" label="Min Spend" suffix="$" append-inner-icon="info" />
          <v-text-field v-model="maxSpend" label="Max Spend" suffix="$" append-inner-icon="info" />
        </div>
      </MpFormSection>

      <MpFormSection
        title="Contact Lists"
        description="Select here all the contact lists you’d like to enable this payment method for. All contacts or those who aren’t part of these enabled contact lists will not see this payment method"
      >
        <v-select v-model="contactLists" :items="CONTACT_LISTS" label="Select Contact Lists" multiple chips closable-chips />
      </MpFormSection>
    </v-card>
  </CurPage>
</template>

<style scoped>
/* Live's two rows of bank fields, four to a row. */
.cur-row-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mp-component-field-groupGap);
  align-items: start;
}
</style>
