<script setup lang="ts">
// Add Field, as live (docs/current-app/specs/contact-fields.md › Add Field): a modal with the
// name, type, default, display name, description and the Edit Profile switch. Save closes it.
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

const open = defineModel<boolean>({ required: true })

const TYPES = ['String', 'Integer', 'Boolean', 'Datetime', 'Text', 'Float']
const name = ref('')
const type = ref('String')
const defaultValue = ref('')
const displayName = ref('')
const description = ref('')
const onProfile = ref(false)

watch(open, (isOpen) => {
  if (isOpen) return
  name.value = defaultValue.value = displayName.value = description.value = ''
  type.value = 'String'
  onProfile.value = false
})
</script>

<template>
  <MpDialog v-model="open" title="Add Field" size="sm">
    <v-text-field v-model="name" label="Field Name *" autofocus />
    <v-select
      v-model="type"
      :items="TYPES"
      label="Field Type *"
      hint="You cannot change Field Type once this custom field is created."
      persistent-hint
    />
    <v-text-field v-model="defaultValue" label="Default Value" />
    <v-text-field v-model="displayName" label="Display Name" hint="This will be shown as the field's name" persistent-hint />
    <v-text-field v-model="description" label="Description" />
    <div>
      <v-switch v-model="onProfile" hide-details>
        <template #label>
          <span class="d-inline-flex align-center ga-2">Add to the Edit Profile Page <v-icon icon="info" size="small" aria-hidden="true" /></span>
        </template>
      </v-switch>
      <div class="text-body-2 text-medium-emphasis">
        Enabling this feature will display this Custom Field data on the Edit Profile page, visible to your contacts.
      </div>
    </div>

    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Save</v-btn>
    </template>
  </MpDialog>
</template>
