<script setup lang="ts">
// Contact Search (Marketing and Service): By Email or By Phone, and the search field whose
// placeholder follows the choice.
import { ref } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'

const by = ref<'email' | 'phone'>('email')
const query = ref('')
</script>

<template>
  <MpFormGrid>
    <!-- Live's radios sit flush above the field: no message line. -->
    <v-radio-group v-model="by" inline hide-details aria-label="Search contacts by">
      <v-radio label="By Email" value="email" />
      <v-radio label="By Phone" value="phone" />
    </v-radio-group>
    <!-- A search field: placeholder and aria-label, no label, as live. -->
    <v-text-field
      v-model="query"
      prepend-inner-icon="search"
      :placeholder="by === 'email' ? 'Search by Email' : 'Search by Phone'"
      :aria-label="by === 'email' ? 'Search by Email' : 'Search by Phone'"
      hide-details
    />
  </MpFormGrid>
</template>
