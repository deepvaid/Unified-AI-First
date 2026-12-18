<script setup lang="ts">
// The editor's Advanced tab: Content Feeds (the feed, and Subject and Preheader written in Liquid)
// beside Web Analytics Query Parameters. Live was still loading its right card when captured, so
// its end is cut off there. The eye, Edit For This Content and Add Parameter were not used and do
// nothing; the content feed select's options were not captured.
import { ref } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import { UTM_PARAMETERS } from './data'

const feed = ref<string | null>(null)
const NONE: string[] = []
const subject = ref('')
const preheader = ref('')
</script>

<template>
  <v-row>
    <v-col cols="12" md="6">
      <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
        <h2 class="mp-section-title">Content Feeds</h2>
        <p class="text-body-2">
          Choose a content feed if you want to use a reusable email template associated with a structured data file to
          provide specific content at send time.
          <a class="mp-link" href="#" @click.prevent>Click here to read more about Content Feeds.</a>
        </p>
        <div class="d-flex align-center ga-2">
          <v-select v-model="feed" :items="NONE" label="Content Feed" class="flex-1-1" />
          <v-btn icon="eye" variant="text" aria-label="View content feed" class="advanced-tab__eye" />
        </div>
        <v-text-field v-model="subject" label="Subject" hint="Use Liquid script to personalize the subject based on the content feed." persistent-hint />
        <v-text-field v-model="preheader" label="Preheader" hint="Use Liquid script to personalize the Preheader based on the content feed." persistent-hint />
      </v-card>
    </v-col>
    <v-col cols="12" md="6">
      <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
        <h2 class="mp-section-title">Web Analytics Query Parameters</h2>
        <p class="text-body-2">
          Each provided name and value pair will be appended as a query string parameter on the end of all website link
          URLs in the content.
          <a class="mp-link" href="#" @click.prevent>Click here to read more about Web Analytics Query Parameters.</a>
        </p>
        <MpAlert tone="info" live="off">
          Note: In order to see conversion events captured in Google Analytics to be attributed to Maropost, please ensure
          the following query parameters are present with the values indicated:
          <ul class="ps-4">
            <li v-for="parameter in UTM_PARAMETERS" :key="parameter">{{ parameter }}</li>
          </ul>
        </MpAlert>
        <div class="d-flex align-center justify-space-between ga-3">
          <span class="font-weight-medium">Default Parameters</span>
          <v-btn variant="outlined">Edit For This Content</v-btn>
        </div>
        <div class="d-flex align-center justify-space-between ga-3">
          <span class="font-weight-medium">Custom Parameters</span>
          <v-btn variant="outlined" prepend-icon="plus">Add Parameter</v-btn>
        </div>
      </v-card>
    </v-col>
  </v-row>
</template>

<style scoped>
/* The eye sits beside the select's box, under its label. */
.advanced-tab__eye {
  margin-top: calc(var(--mp-component-field-labelHeight) + var(--mp-component-field-labelGap));
}
</style>
