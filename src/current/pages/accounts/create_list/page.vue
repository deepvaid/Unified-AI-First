<script setup lang="ts">
// New List — live /accounts/:accountId/create_list (docs/current-app/specs/create-list.md).
// The Contact Lists trail as the eyebrow with a back link, the title and its line, one long form (the general
// fields card, the Email Campaign Fields card, the Carts card), then Cancel and Save. Both go back to Contact Lists; nothing
// is stored. Save waits for a list name and an address, as live.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../kit/CurPage.vue'
import { cur } from '../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)
const listsPath = cur(`/accounts/${accountId}/lists`)
const crumbs = [{ title: 'Contact Lists', to: listsPath }, { title: 'New List' }]

const LIST_TYPES: string[] = ['Normal', 'Suppressed']
const YES_NO: string[] = ['Yes', 'No']
const LANGUAGES: string[] = ['English']
const NO_BRANDS: string[] = []

const name = ref('')
const listType = ref('Normal')
const manageSubscription = ref('No')
const brand = ref<string | null>(null)
const displayName = ref('')
const description = ref('')
const postUrl = ref('')
const fromName = ref('')
const fromEmail = ref('')
const replyTo = ref('')
const language = ref('English')
const address = ref('')

const valid = computed(() => !!name.value.trim() && !!address.value.trim())

const TIPS = {
  manage:
    'Manage Subscription allows the subscribers to customize their experience by selecting the lists they want to subscribe to or unsubscribe from.',
  display: 'The name of the list that is shown on the Manage Subscription page.',
  description: 'The description of the list as it appears in the Manage Subscription page.',
  postUrl: "A web hook that will fire each time a contact's subscription …",
}
</script>

<template>
  <CurPage title="New List" subtitle="Enter details for New List" :breadcrumb="crumbs">
    <div class="cur-create-list">
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpFormGrid :cols="1">
          <v-text-field v-model="name" label="List Name *" counter="150" persistent-counter maxlength="150" />
          <div class="cur-create-list__pair">
            <v-select v-model="listType" :items="LIST_TYPES" label="List Type" />
            <div class="cur-create-list__tipped">
              <v-select v-model="manageSubscription" :items="YES_NO" label="Add to Manage Subscription Page" />
              <v-tooltip location="end" max-width="360" :text="TIPS.manage">
                <template #activator="{ props: tip }">
                  <v-btn v-bind="tip" icon="info" variant="text" size="small" aria-label="About Add to Manage Subscription Page" />
                </template>
              </v-tooltip>
            </div>
          </div>
          <v-select v-model="brand" :items="NO_BRANDS" label="Brand" no-data-text="No data available" />
          <div class="mp-form-grid__trailing">
            <v-text-field v-model="displayName" label="Display Name" />
            <v-tooltip location="end" max-width="360" :text="TIPS.display">
              <template #activator="{ props: tip }">
                <v-btn v-bind="tip" icon="info" variant="text" size="small" aria-label="About Display Name" />
              </template>
            </v-tooltip>
          </div>
          <div class="mp-form-grid__trailing">
            <v-text-field v-model="description" label="Description" />
            <v-tooltip location="end" max-width="360" :text="TIPS.description">
              <template #activator="{ props: tip }">
                <v-btn v-bind="tip" icon="info" variant="text" size="small" aria-label="About Description" />
              </template>
            </v-tooltip>
          </div>
          <div class="mp-form-grid__trailing">
            <v-text-field v-model="postUrl" label="Post URL" />
            <v-tooltip location="end" max-width="360" :text="TIPS.postUrl">
              <template #activator="{ props: tip }">
                <v-btn v-bind="tip" icon="info" variant="text" size="small" aria-label="About Post URL" />
              </template>
            </v-tooltip>
          </div>
        </MpFormGrid>
      </v-card>

      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="Email Campaign Fields" />
        <MpFormGrid :cols="2">
          <v-text-field v-model="fromName" label="From Name" />
          <v-text-field v-model="fromEmail" label="From Email" />
          <v-text-field v-model="replyTo" label="Reply To" />
          <v-select v-model="language" :items="LANGUAGES" label="Language" />
          <v-text-field v-model="address" label="Address *" class="mp-form-grid__full" />
        </MpFormGrid>
      </v-card>

      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="Carts" />
        <p>
          Set up a Cart Integration to view relevant details.
          <router-link class="mp-link" :to="cur(`/accounts/${accountId}/integrations`)">Click here</router-link>
          to set it up now.
        </p>
      </v-card>

      <div class="d-flex ga-2">
        <v-btn variant="outlined" :to="listsPath">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!valid" :to="listsPath">Save</v-btn>
      </div>
    </div>
  </CurPage>
</template>

<style scoped>
/* Live's form sits in a column inset from both sides of the content. */
.cur-create-list {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
  padding-inline: var(--mp-space-80);
}

.cur-create-list__pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-16);
}

.cur-create-list__tipped {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-8);
}

.cur-create-list__tipped > :first-child {
  flex: 1 1 auto;
  min-width: 0;
}

/* The ⓘ sits on its field's box line, under the field's label, as MpFormGrid's trailing action does. */
.cur-create-list__tipped > .v-btn {
  margin-top: calc(var(--mp-component-field-labelHeight) + var(--mp-component-field-labelGap));
  block-size: var(--mp-component-control-height);
  inline-size: var(--mp-component-control-height);
}
</style>
