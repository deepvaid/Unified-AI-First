<script setup lang="ts">
// Create Gift Card, live /commerce/:accountId/gift-cards/create (docs/current-app/specs/gift-card-create.md).
// General Information, Contact and Expiration Date on the left; status, sales channels (with the
// error shown from the start, as live) and image on the right. Nothing is created: Save and Cancel
// go back to the Gift Cards list.
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { people } from '../../../../kit/seed'
import { cur } from '../../../../paths'
import ContactDialog from './ContactDialog.vue'
import ExpiryDialog from './ExpiryDialog.vue'
import SalesChannelsDialog from './SalesChannelsDialog.vue'

const route = useRoute()
const listPath = cur(`/commerce/${String(route.params.accountId)}/gift-cards`)

const form = reactive({ initial: '', message: '' })
const STATUSES: string[] = ['Published', 'Draft']
const status = ref('Published')
const contact = ref<string | null>(null)
const CONTACTS: string[] = people(8).map((p) => p.email)
const expires = ref('')
const channels = ref<string[]>([])
const open = reactive({ contact: false, channels: false, expiry: false })
const expiryText = computed(() => expires.value || 'No expiration')
</script>

<template>
  <CurPage title="Create Gift Card" eyebrow="Gift Cards · Create" :back-to="listPath">
    <template #actions>
      <v-btn variant="text" :to="listPath">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :to="listPath">Save</v-btn>
    </template>

    <div class="cur-gc">
      <div class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="General Information" />
          <div class="d-flex flex-column ga-4">
            <v-text-field v-model="form.initial" label="Initial Value*" />
            <v-text-field v-model="form.message" label="Gift Card Message" />
          </div>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Contact" />
          <div class="d-flex align-center ga-3">
            <!-- No label of its own, as live: a search with a placeholder. -->
            <v-autocomplete
              v-model="contact"
              :items="CONTACTS"
              placeholder="Search existing contact"
              aria-label="Search existing contact"
              prepend-inner-icon="search"
              hide-details
            />
            <strong>OR</strong>
            <v-btn variant="outlined" prepend-icon="plus" @click="open.contact = true">Create new contact</v-btn>
          </div>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader
            title="Expiration Date"
            description="Countries have different laws for gift card expiry dates. Check the laws for your country before changing this date."
          />
          <v-text-field
            :model-value="expiryText"
            label="Expires on"
            append-inner-icon="calendar"
            readonly
            @click="open.expiry = true"
          />
        </v-card>
      </div>

      <div class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Gift Card Status" />
          <v-select v-model="status" :items="STATUSES" aria-label="Gift Card Status" hide-details />
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader
            title="Sales Channels *"
            description="Define which sales channels this gift card is applicable for redeem. This gift card will be applicable only for those sales channels."
          >
            <template #actions>
              <v-btn icon="plus" variant="outlined" aria-label="Select sales channels" @click="open.channels = true" />
            </template>
          </MpSectionHeader>
          <p v-if="!channels.length" class="text-caption text-error mb-0">Select at least one sales channel</p>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Image" description="Add image of your gift card." />
          <div class="cur-gc__drop">
            <v-icon icon="upload" color="primary" />
            <span class="text-body-1 font-weight-bold">Drag and drop image here</span>
            <span class="text-body-2">or</span>
            <v-btn color="primary" variant="flat" prepend-icon="upload">Choose file</v-btn>
            <span class="text-caption text-medium-emphasis">JPG, PNG, GIF, WebP up to 20MB each</span>
          </div>
        </v-card>
      </div>
    </div>

    <ContactDialog v-model="open.contact" />
    <SalesChannelsDialog v-model="open.channels" v-model:channels="channels" select-all />
    <ExpiryDialog v-model="open.expiry" v-model:value="expires" title="Add Expiration Date" />
  </CurPage>
</template>

<style scoped lang="scss">
.cur-gc {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  align-items: start;
  gap: var(--mp-space-24);
}

@media (max-width: $mp-layout-breakpointCompact) {
  .cur-gc {
    grid-template-columns: minmax(0, 1fr);
  }
}

.cur-gc__drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-8);
  padding: var(--mp-space-24);
  border: 1px dashed var(--border-default, currentColor);
  border-radius: var(--mp-component-card-radius);
}
</style>
