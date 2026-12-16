<script setup lang="ts">
// Connect Stripe account, as live (docs/current-app/specs/settings-taxes.md › Connect Stripe Account):
// the guide line, the account fields (Select Sales Channel already shows its error when the drawer
// opens, as live), then Head Office Address. No API key is asked. Nothing connects: Connect closes,
// Cancel puts the values back.
import { computed, ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { COUNTRIES, MODES, SALES_CHANNELS, STATES, TAX_CATEGORIES } from './data'

const open = defineModel<boolean>({ required: true })

const blank = () => ({
  name: '',
  channel: null as string | null,
  category: null as string | null,
  mode: 'Sandbox',
  country: 'Australia' as string | null,
  street: '',
  state: null as string | null,
  city: '',
  zip: '',
})
const form = ref(blank())
watch(open, (isOpen) => {
  if (isOpen) form.value = blank()
})
const channelError = computed(() => (form.value.channel ? [] : ['Sales channels is required.']))
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Connect Stripe account" size="md">
    <p class="text-body-2 text-medium-emphasis">
      For a step-by-step guide on how to create an integration between Maropost and Stripe, refer to Integration with
      Maropost Commerce Cloud. <a class="mp-link" href="#" @click.prevent>Learn More</a>
    </p>
    <MpFormGrid>
      <v-text-field v-model="form.name" label="Internal Account Name*" />
      <v-select v-model="form.channel" :items="SALES_CHANNELS" label="Select Sales Channel*" :error-messages="channelError" />
      <v-select v-model="form.category" :items="TAX_CATEGORIES" label="Default Tax Category*" />
      <v-select v-model="form.mode" :items="MODES" label="Mode" />
    </MpFormGrid>
    <MpFormSection title="Head Office Address" />
    <MpFormGrid>
      <v-autocomplete v-model="form.country" :items="COUNTRIES" label="Country*" chips closable-chips />
      <v-text-field
        v-model="form.street"
        label="Street Name*"
        append-inner-icon="search"
        hint="Search will be limited to the selected country"
        persistent-hint
      />
      <v-select v-model="form.state" :items="STATES" label="State/Province/Region*" />
      <v-text-field v-model="form.city" label="City*" />
      <v-text-field v-model="form.zip" label="Zip/Postal Code*" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Connect</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
