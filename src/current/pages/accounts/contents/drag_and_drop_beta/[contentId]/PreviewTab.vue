<script setup lang="ts">
// The editor's Preview tab: Select User beside the Preview card, empty until Render Preview draws
// the sample email.
import { ref } from 'vue'
import EmailPreview from '../../[contentId]/EmailPreview.vue'
import SelectUserCard from '../../[contentId]/SelectUserCard.vue'

const rendered = ref(false)
</script>

<template>
  <v-row>
    <v-col cols="12" md="3">
      <SelectUserCard searchLabel="Search by Email" />
    </v-col>
    <v-col cols="12" md="9">
      <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
        <div class="d-flex align-center justify-space-between ga-2">
          <h2 class="mp-section-title">Preview</h2>
          <v-btn color="primary" variant="flat" @click="rendered = true">Render Preview</v-btn>
        </div>
        <v-divider />
        <EmailPreview v-if="rendered" />
        <div v-else class="preview-tab__empty" />
      </v-card>
    </v-col>
  </v-row>
</template>

<style scoped>
/* The card's empty body before a render, as tall as live's. */
.preview-tab__empty {
  min-height: var(--mp-space-80);
}
</style>
