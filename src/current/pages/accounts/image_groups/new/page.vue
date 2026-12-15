<script setup lang="ts">
// New Group — live /accounts/:accountId/image_groups/new (docs/current-app/specs/optimise-on-open.md),
// first screen: name, the Default Image and Expiry Image cards joined by a plus, Cancel and Save.
// Save and Cancel go back to the list; nothing is stored.
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/image_groups`)
const crumbs = [{ title: 'My Image Groups', to: listPath }, { title: 'New Group' }]

const name = ref('')
const defaultUrl = ref('https://')
const expiryUrl = ref('https://')
const date = ref('')
const time = ref<string | null>(null)
const TIMES: string[] = ['12:00 AM', '6:00 AM', '12:00 PM', '6:00 PM']

function back() {
  router.push(listPath)
}
</script>

<template>
  <CurPage title="New Group" :breadcrumb="crumbs">
    <div class="d-flex flex-column ga-6">
      <p class="mb-0 text-body-2">
        An Optimize on Open image group is a single image tag that can display a different image in an email depending upon the date and time the email is being viewed. To learn more, see
        <a class="mp-link" href="#" @click.prevent>Optimize on Open Image Groups</a>
      </p>
      <v-text-field v-model="name" label="Image Group Name *" />

      <div class="cur-og-cards">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <MpSectionHeader title="Default Image">
            <template #actions><v-icon icon="info" aria-label="About the default image" /></template>
          </MpSectionHeader>
          <div class="cur-og-image"><v-icon icon="image" size="x-large" /></div>
          <div><v-btn variant="outlined">Add Image</v-btn></div>
          <v-text-field v-model="defaultUrl" label="Click-through URL *" />
          <MpFormGrid :cols="2">
            <v-text-field v-model="date" label="Expiration Date *" type="date" append-inner-icon="calendar" />
            <v-select v-model="time" :items="TIMES" label="Expiration Time *" append-inner-icon="clock" />
          </MpFormGrid>
        </v-card>

        <v-btn icon="plus" variant="flat" color="primary" aria-label="Add an image" class="cur-og-plus" />

        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <MpSectionHeader title="Expiry Image">
            <template #actions><v-icon icon="info" aria-label="About the expiry image" /></template>
          </MpSectionHeader>
          <div class="cur-og-image"><v-icon icon="image" size="x-large" /></div>
          <div><v-btn variant="outlined">Add Image</v-btn></div>
          <v-text-field v-model="expiryUrl" label="Click-through URL *" />
          <MpAlert tone="info" live="off">There is no expiry date and time for this image.</MpAlert>
        </v-card>
      </div>

      <div class="d-flex justify-end ga-3">
        <v-btn variant="outlined" @click="back">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="back">Save</v-btn>
      </div>
    </div>
  </CurPage>
</template>

<style scoped>
.cur-og-cards {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: stretch;
  gap: var(--mp-space-16);
}

.cur-og-plus {
  align-self: center;
}

.cur-og-image {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: var(--mp-space-80);
  padding-block: var(--mp-space-48);
  border: 1px solid var(--mp-border-default, currentColor);
  border-radius: var(--mp-component-card-radius);
  color: var(--on-surface-muted);
}
</style>
