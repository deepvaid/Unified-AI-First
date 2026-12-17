<script setup lang="ts">
// New Contact — live /accounts/:accountId/contact/new (docs/current-app/specs/new-contact.md).
// The older layout: the Contacts breadcrumb, the title with the standing "required" notice beside it,
// four cards in a centred column, the journey toggle, then Cancel and Save. Both go back to All
// Contacts; nothing is stored.
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'
import AddCustomFieldDrawer from './AddCustomFieldDrawer.vue'
import { ACCOUNT_LISTS, ACCOUNT_TAGS, JOURNEY_TOOLTIP, type CustomField, type FieldType } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const contactsPath = cur(`/accounts/${accountId}/contacts`)
const crumbs = [{ title: 'Contacts', to: contactsPath }, { title: 'New Contact' }]

const noticeShown = ref(true)
const firstName = ref('')
const lastName = ref('')
const email = ref('')
const phone = ref('')
const list = ref<string | null>(null)
const optEmail = ref(false)
const optSms = ref(false)
const tags = ref<string[]>([])
const triggerJourneys = ref(true)

// Live's rule: an email or a phone number makes a contact. The list waits for one, and each opt-in
// waits for the list and its own channel; choosing a list ticks every channel it can.
const hasIdentity = computed(() => !!email.value.trim() || !!phone.value.trim())
const emailOptOpen = computed(() => !!list.value && !!email.value.trim())
const smsOptOpen = computed(() => !!list.value && !!phone.value.trim())
watch(hasIdentity, (has) => {
  if (!has) list.value = null
})
watch(list, () => {
  optEmail.value = emailOptOpen.value
  optSms.value = smsOptOpen.value
})
watch(emailOptOpen, (isOpen) => {
  if (!isOpen) optEmail.value = false
})
watch(smsOptOpen, (isOpen) => {
  if (!isOpen) optSms.value = false
})

const drawerOpen = ref(false)
const fields = ref<CustomField[]>([])
const fieldSearch = ref('')
const textValues = ref<Record<string, string>>({})
const flagValues = ref<Record<string, boolean>>({})
const visibleFields = computed(() => {
  const query = fieldSearch.value.trim().toLowerCase()
  return fields.value.filter((field) => field.name.toLowerCase().includes(query))
})
const INPUT_TYPE: Record<FieldType, string> = { String: 'text', Integer: 'number', Boolean: 'text', Datetime: 'date', Text: 'text', Float: 'number' }

function addField(field: CustomField) {
  fields.value = [...fields.value, field]
  if (field.type === 'Boolean') flagValues.value[field.name] = field.defaultValue === 'true'
  else textValues.value[field.name] = field.defaultValue
}
</script>

<template>
  <CurPage title="New Contact" :breadcrumb="crumbs">
    <template #actions>
      <MpAlert v-if="noticeShown" tone="warning" icon="info" dismissible @dismiss="noticeShown = false">
        Email or Phone Number is required to create a contact
      </MpAlert>
    </template>

    <div class="cur-new-contact">
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="Contact Details" />
        <MpFormGrid :cols="2">
          <v-text-field v-model="firstName" label="First Name" />
          <v-text-field v-model="lastName" label="Last Name" />
          <v-text-field v-model="email" label="Email" />
          <v-text-field v-model="phone" label="Phone Number" hint="Please include country code with Phone Number" persistent-hint />
        </MpFormGrid>
      </v-card>

      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="List Subscription" description="Select List Name and Opt In Statuses" />
        <div class="d-flex flex-column ga-4">
          <MpFormGrid :cols="2">
            <v-autocomplete v-model="list" :items="ACCOUNT_LISTS" label="Select List" :disabled="!hasIdentity" clearable />
          </MpFormGrid>
          <MpFormGrid :cols="2">
            <v-checkbox v-model="optEmail" label="Opted in for Email notifications" :disabled="!emailOptOpen" />
            <v-checkbox v-model="optSms" label="Opted in for SMS notifications" :disabled="!smsOptOpen" />
          </MpFormGrid>
        </div>
      </v-card>

      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="Contact Tags" description="Select Tags for New Contact" />
        <v-autocomplete v-model="tags" :items="ACCOUNT_TAGS" label="Tags" multiple chips closable-chips />
      </v-card>

      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader :title="`Custom Fields (${visibleFields.length})`" description="Select Custom Fields for New Contact">
          <template #actions>
            <v-btn variant="outlined" @click="drawerOpen = true">Add Field</v-btn>
          </template>
        </MpSectionHeader>
        <v-text-field v-model="fieldSearch" prepend-inner-icon="search" placeholder="Search" aria-label="Search custom fields" />
        <MpEmptyState v-if="!visibleFields.length" title="No field available" :heading-level="3" />
        <MpFormGrid v-else :cols="2" class="mt-4">
          <template v-for="field in visibleFields" :key="field.name">
            <v-checkbox v-if="field.type === 'Boolean'" v-model="flagValues[field.name]" :label="field.displayName || field.name" />
            <v-text-field v-else v-model="textValues[field.name]" :label="field.displayName || field.name" :type="INPUT_TYPE[field.type]" />
          </template>
        </MpFormGrid>
      </v-card>

      <div class="d-flex align-center ga-1">
        <v-switch v-model="triggerJourneys" label="Trigger Journey Campaigns" class="flex-grow-0" />
        <v-tooltip location="top" max-width="360">
          <template #activator="{ props: tip }">
            <v-btn v-bind="tip" icon="info" variant="text" size="small" aria-label="About Trigger Journey Campaigns" />
          </template>
          <p v-for="line in JOURNEY_TOOLTIP" :key="line" class="cur-new-contact__tip">{{ line }}</p>
        </v-tooltip>
      </div>

      <div class="d-flex ga-2">
        <v-btn variant="outlined" :to="contactsPath">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!hasIdentity" :to="contactsPath">Save</v-btn>
      </div>
    </div>

    <AddCustomFieldDrawer v-model="drawerOpen" @save="addField" />
  </CurPage>
</template>

<style scoped>
/* Live's form sits in a column inset from both sides of the content. */
.cur-new-contact {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
  padding-inline: var(--mp-space-80);
}

.cur-new-contact__tip + .cur-new-contact__tip {
  margin-top: var(--mp-space-8);
}
</style>
