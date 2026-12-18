<script setup lang="ts">
import type { AddressInput } from '@/storefront/addressBook'

// The fields of one address (MCB-12397): a new delivery address and the billing
// address at checkout, and an address edited in the account. The parent owns the
// buttons, the rules (addressErrors) and when the errors show.
// P4-8 — out of system on purpose: see StorefrontLayout.vue.

const props = defineProps<{
  /** Starts every field's id: `<idPrefix>-name`, `<idPrefix>-line1`… */
  idPrefix: string
  /** Who it is for: the browser fills a delivery address from shipping, a billing address from billing. */
  purpose: 'delivery' | 'billing'
  /** What the country list offers. */
  countries: readonly string[]
  /** What is wrong, by field; shown as given. */
  errors: Partial<Record<keyof AddressInput, string>>
}>()

const address = defineModel<AddressInput>({ required: true })

const id = (field: string): string => `${props.idPrefix}-${field}`
const auto = (field: string): string => `${props.purpose === 'billing' ? 'billing' : 'shipping'} ${field}`
const describedBy = (field: keyof AddressInput): string | undefined => (props.errors[field] ? id(`${field}-err`) : undefined)
</script>

<template>
  <div class="sf-af">
    <div class="sf-field">
      <label :for="id('name')">{{ purpose === 'billing' ? 'Name' : 'Who receives it' }}</label>
      <input :id="id('name')" v-model="address.name" class="sf-input" :autocomplete="auto('name')" :aria-invalid="!!errors.name" :aria-describedby="describedBy('name')">
      <span v-if="errors.name" :id="id('name-err')" class="sf-field__error">{{ errors.name }}</span>
    </div>
    <div class="sf-field">
      <label :for="id('company')">Company (optional)</label>
      <input :id="id('company')" v-model="address.company" class="sf-input" :autocomplete="auto('organization')">
    </div>
    <div class="sf-field sf-af__full">
      <label :for="id('line1')">Street address</label>
      <input :id="id('line1')" v-model="address.line1" class="sf-input" :autocomplete="auto('address-line1')" :aria-invalid="!!errors.line1" :aria-describedby="describedBy('line1')">
      <span v-if="errors.line1" :id="id('line1-err')" class="sf-field__error">{{ errors.line1 }}</span>
    </div>
    <div class="sf-field">
      <label :for="id('city')">City</label>
      <input :id="id('city')" v-model="address.city" class="sf-input" :autocomplete="auto('address-level2')" :aria-invalid="!!errors.city" :aria-describedby="describedBy('city')">
      <span v-if="errors.city" :id="id('city-err')" class="sf-field__error">{{ errors.city }}</span>
    </div>
    <div class="sf-af__pair">
      <div class="sf-field">
        <label :for="id('region')">State</label>
        <input :id="id('region')" v-model="address.region" class="sf-input" :autocomplete="auto('address-level1')">
      </div>
      <div class="sf-field">
        <label :for="id('postalCode')">ZIP code</label>
        <input :id="id('postalCode')" v-model="address.postalCode" class="sf-input" :autocomplete="auto('postal-code')" :aria-invalid="!!errors.postalCode" :aria-describedby="describedBy('postalCode')">
        <span v-if="errors.postalCode" :id="id('postalCode-err')" class="sf-field__error">{{ errors.postalCode }}</span>
      </div>
    </div>
    <div class="sf-field sf-af__full">
      <label :for="id('country')">Country</label>
      <select :id="id('country')" v-model="address.country" class="sf-input" :autocomplete="auto('country-name')" :aria-invalid="!!errors.country" :aria-describedby="describedBy('country')">
        <option v-for="country in countries" :key="country">{{ country }}</option>
      </select>
      <span v-if="errors.country" :id="id('country-err')" class="sf-field__error">{{ errors.country }}</span>
    </div>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sf-af {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.sf-af__full {
  grid-column: 1 / -1;
}

.sf-af__pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

@media (max-width: 600px) {
  .sf-af {
    grid-template-columns: 1fr;
  }
}
</style>
