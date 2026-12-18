<script setup lang="ts">
// Add Custom Field, as live (docs/current-app/specs/new-contact.md › Add Field): the six fields in
// live's order, the Edit Profile toggle, and Save at the end of the form. Save hands the field to the
// page and closes; nothing is kept.
import { ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { FIELD_TYPES, type CustomField, type FieldType } from './data'

const open = defineModel<boolean>({ required: true })
const emit = defineEmits<{ save: [field: CustomField] }>()

const name = ref('')
const type = ref<FieldType>('String')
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

function save() {
  if (name.value.trim()) {
    emit('save', {
      name: name.value.trim(),
      type: type.value,
      defaultValue: defaultValue.value,
      displayName: displayName.value.trim(),
      description: description.value,
      onProfile: onProfile.value,
    })
  }
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Add Custom Field" size="lg">
    <MpFormGrid>
      <v-text-field v-model="name" label="Field Name *" />
      <v-select
        v-model="type"
        :items="FIELD_TYPES"
        label="Field Type *"
        hint="You cannot change Field Type once this custom field is created."
        persistent-hint
      />
      <v-text-field v-model="defaultValue" label="Default Value" />
      <v-text-field v-model="displayName" label="Display Name" hint="This will be shown as the field's name" persistent-hint />
      <v-text-field v-model="description" label="Description" />
      <v-switch
        v-model="onProfile"
        hint="Enabling this feature will display this Custom Field data on the Edit Profile page, visible to your contacts."
        persistent-hint
      >
        <template #label>
          <span class="d-flex align-center ga-1">
            Add to the Edit Profile Page
            <v-icon size="small" aria-hidden="true">info</v-icon>
          </span>
        </template>
      </v-switch>
    </MpFormGrid>
    <div>
      <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
    </div>
  </MpDrawerWrapper>
</template>
