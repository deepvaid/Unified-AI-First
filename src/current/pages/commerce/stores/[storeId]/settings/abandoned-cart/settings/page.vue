<script setup lang="ts">
// Abandoned Carts, Settings — live …/settings/abandoned-cart/settings (docs/current-app/specs/store-admin.md).
import { reactive } from 'vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { useToast } from '@/composables/useToast'
import { useStorePage } from '../../../../../../../kit/useStorePage'
import CartTabs from '../../../CartTabs.vue'

const { store, at } = useStorePage()
const { success } = useToast()
const form = reactive({ delay: 60, mode: 'cart', sender: `no-reply@${store.key}.example.com`, reply: `support@${store.key}.example.com` })
</script>

<template>
  <CartTabs tab="settings">
    <template #actions>
      <v-btn variant="outlined" :to="at('settings')">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="success('Abandoned cart settings saved.')">Save</v-btn>
    </template>
    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpFormGrid :cols="2">
        <v-text-field v-model.number="form.delay" type="number" min="1" label="Idle Delay" suffix="minute(s)" hint="Send reminder after" persistent-hint />
        <MpFormField label="Funnel Control Mode">
          <template #default="{ labelId }">
            <v-radio-group v-model="form.mode" inline :aria-labelledby="labelId">
              <v-radio label="Cart-Level" value="cart" />
              <v-radio label="Checkout-Level" value="checkout" />
            </v-radio-group>
          </template>
        </MpFormField>
        <v-text-field v-model="form.sender" label="Sender" />
        <v-text-field v-model="form.reply" label="Reply-To" />
      </MpFormGrid>
    </v-card>
  </CartTabs>
</template>
