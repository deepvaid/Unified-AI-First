<script setup lang="ts">
// POS channel editor › New Manual Payment Method — live /commerce/:accountId/pos/:id/settings/payments/manual-payment-method/new
// (docs/current-app/specs/sales-channel-edit.md). Same form card as Retail's: Type and Status, Checkout Page, Order Confirmation
// Page, Merchant Payment Details, Contact Lists. The back link, Cancel and Save go to the Payments tab; nothing is stored.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpRichTextArea from '@/components/MpRichTextArea.vue'
import CurPage from '../../../../../../../../kit/CurPage.vue'
import { cur } from '../../../../../../../../paths'
import { CONTACT_LISTS, METHOD_STATUSES, PAYMENT_TYPES } from '../../../../../../retail/payments/data'
import PosEditorShell from '../../../../PosEditorShell.vue'

const route = useRoute()
const paymentsPath = cur(`/commerce/${String(route.params.accountId)}/pos/${String(route.params.posId)}/settings/payments`)

const paymentType = ref<string | null>(null)
const status = ref('Active')
const displayName = ref('')
const checkoutDescription = ref('')
const instructions = ref('')
const bankName = ref('')
const accountName = ref('')
const branchCode = ref('')
const accountNumber = ref('')
const surcharge = ref('0.00')
const minSpend = ref('0.00')
const maxSpend = ref('')
const contactLists = ref<string[]>([])
</script>

<template>
  <PosEditorShell>
    <CurPage title="New Manual Payment Method" eyebrow="Sales Channels · POS · Payments · New" :back-to="paymentsPath">
      <template #actions>
        <v-btn variant="outlined" :to="paymentsPath">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :to="paymentsPath">Save</v-btn>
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
          <div class="cur-row-4">
            <v-text-field v-model="bankName" label="Name of Bank" />
            <v-text-field v-model="accountName" label="Bank Account Name" />
            <v-text-field v-model="branchCode" label="Branch Code" />
            <v-text-field v-model="accountNumber" label="Bank Account Number" />
            <v-text-field v-model="surcharge" label="Surcharge" suffix="%" />
            <v-text-field v-model="minSpend" label="Min Spend" suffix="$" />
            <v-text-field v-model="maxSpend" label="Max Spend" suffix="$" />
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
  </PosEditorShell>
</template>

<style scoped>
.cur-row-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mp-component-field-groupGap);
  align-items: start;
}
</style>
