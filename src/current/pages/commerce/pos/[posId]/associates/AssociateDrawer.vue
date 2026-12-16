<script setup lang="ts">
// Create / Edit Associate — live's right drawer over the Associates list (docs/current-app/specs/pos-associate-new.md,
// pos-associate-edit.md). Create opens already showing its required errors; Edit is filled from the clicked row, its
// PIN empty and its Role the raw code live shows, and Save waits for a change. Nothing is stored.
import { computed, ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'

const props = defineProps<{ mode: 'new' | 'edit'; name?: string; active?: boolean }>()
const open = defineModel<boolean>({ default: false })

const ROLES: string[] = ['Store Manager', 'Sales Associate']
const ACTIVE: string[] = ['Active', 'Inactive']

const firstName = ref('')
const lastName = ref('')
const pin = ref('')
const role = ref<string | null>(null)
const active = ref('Active')
// What the form held when it opened: Save waits until a field differs from it.
const opened = ref('')
const values = () => JSON.stringify([firstName.value, lastName.value, pin.value, role.value, active.value])
const dirty = computed(() => values() !== opened.value)

watch(open, (isOpen) => {
  if (!isOpen) return
  const [first = '', ...rest] = (props.name ?? '').split(' ')
  firstName.value = props.mode === 'edit' ? first : ''
  lastName.value = props.mode === 'edit' ? rest.join(' ') : ''
  pin.value = ''
  role.value = props.mode === 'edit' ? 'full_user' : null
  active.value = props.mode === 'edit' && !props.active ? 'Inactive' : 'Active'
  opened.value = values()
})

const errors = computed(() => props.mode === 'new' || dirty.value)
const required = (value: string | null, label: string) => (errors.value && !value ? [`${label} is required.`] : [])
const canSave = computed(() => dirty.value && !!firstName.value && !!lastName.value && !!role.value)
</script>

<template>
  <MpDrawerWrapper v-model="open" :title="mode === 'new' ? 'Create Associate' : 'Edit Associate'" size="md">
    <MpFormGrid :cols="1">
      <v-text-field v-model="firstName" label="First Name *" :error-messages="required(firstName, 'First Name')" />
      <v-text-field v-model="lastName" label="Last Name *" :error-messages="required(lastName, 'Last Name')" />
      <v-text-field v-model="pin" label="PIN *" type="password" autocomplete="off" />
      <v-select v-model="role" :items="ROLES" label="Role *" :error-messages="required(role, 'Role')" />
      <v-select v-model="active" :items="ACTIVE" label="Active" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!canSave" @click="open = false">{{ mode === 'new' ? 'Add' : 'Save' }}</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
