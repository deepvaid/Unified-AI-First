<script setup lang="ts">
// "Select User": whom the preview is rendered for, a contact or a list, and the search field.
// The content page and the editor's Preview tab both show it; only the field's label differs.
import { ref } from 'vue'

defineProps<{ searchLabel: string }>()

const by = ref<'contact' | 'list'>('contact')
const search = ref('')
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
    <div class="d-flex align-center ga-2">
      <h2 class="mp-section-title">Select User</h2>
      <v-icon icon="info" size="small" aria-hidden="true" />
    </div>
    <!-- A radio pair with no group label of its own, as live. -->
    <v-radio-group v-model="by" aria-label="Select User" hide-details>
      <v-radio label="Contact" value="contact" />
      <v-radio label="List" value="list" />
    </v-radio-group>
    <v-text-field v-model="search" :label="searchLabel" append-inner-icon="search" />
  </v-card>
</template>
