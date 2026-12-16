<script setup lang="ts">
// Create Product Category, as live (docs/current-app/specs/settings-product-categories.md › New):
// name, parent (Root), description, "is Active" and Visibility side by side, then SEO Settings.
// Edit opens it with the row's values. Save stores nothing; Cancel puts the values back.
import { ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { PARENT_OPTIONS, STATUS_OPTIONS, VISIBILITY_OPTIONS, type CategoryRow } from './data'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{ row: CategoryRow | null }>()

const blank = () => ({ name: '', parent: 'Root', description: '', status: 'Active', visibility: 'Public', seoTitle: '', metaDescription: '', handle: '' })
const form = ref(blank())

watch(open, (isOpen) => {
  if (!isOpen) return
  const row = props.row
  form.value = row ? { ...blank(), name: row.name, parent: row.parent, status: row.status, visibility: row.visibility } : blank()
})
</script>

<template>
  <MpDrawerWrapper v-model="open" :title="row ? 'Edit Product Category' : 'Create Product Category'" size="md">
    <MpFormGrid :cols="2">
      <v-text-field v-model="form.name" label="Name*" class="mp-form-grid__full" />
      <v-select v-model="form.parent" :items="PARENT_OPTIONS" label="Parent Category" chips class="mp-form-grid__full" />
      <v-textarea v-model="form.description" label="Description" rows="3" class="mp-form-grid__full" />
      <v-select v-model="form.status" :items="STATUS_OPTIONS" label="is Active" />
      <v-select v-model="form.visibility" :items="VISIBILITY_OPTIONS" label="Visibility" />
    </MpFormGrid>
    <MpFormSection title="SEO Settings" />
    <MpFormGrid>
      <v-text-field v-model="form.seoTitle" label="Title" />
      <v-text-field v-model="form.metaDescription" label="Meta Description" />
      <v-text-field v-model="form.handle" label="URL handle" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Save</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
