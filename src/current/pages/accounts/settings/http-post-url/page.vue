<script setup lang="ts">
// HTTP Post URL — live /accounts/:accountId/settings/http-post-url (docs/current-app/specs/settings-http-post-url.md).
// One field and Save changes in a card; Save waits for a change and leaves the value as typed.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)

const saved = ref('')
const url = ref(saved.value)
const changed = computed(() => url.value !== saved.value)
function save() {
  saved.value = url.value
}
</script>

<template>
  <CurPage title="HTTP Post URL" :breadcrumb="[{ title: 'Settings', to: cur(`/accounts/${accountId}/settings`) }, { title: 'HTTP Post URL' }]">
    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <p class="text-medium-emphasis">
        Maropost will send a POST of a contact's information when a contact is added or changed to this webhook URL.
        <a class="mp-link" href="#" @click.prevent>Click here to learn more about HTTP Post URL.</a>
      </p>
      <v-text-field v-model="url" label="HTTP Post URL" />
      <div><v-btn color="primary" variant="flat" :disabled="!changed" @click="save">Save Changes</v-btn></div>
    </v-card>
  </CurPage>
</template>
