<script setup lang="ts">
// The editor's Footer tab: which footer the content carries ("Footer Details") and its preview
// with Edit Footer, then the note on the tags a footer must have. Live's preview was still loading
// when captured; the replica shows the default footer. Edit Footer was not used and does nothing.
import { ref } from 'vue'
import EmailFooter from '../../[contentId]/EmailFooter.vue'
import { FOOTERS, FOOTER_ADDRESS_TAG, FOOTER_UNSUBSCRIBE_TAGS } from './data'

const footer = ref(FOOTERS[0]!)
const [unsubscribeLink, unsubscribeUrl, oneClick] = FOOTER_UNSUBSCRIBE_TAGS
</script>

<template>
  <v-row>
    <v-col cols="12" md="3">
      <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
        <h2 class="mp-section-title">Footer Details</h2>
        <!-- The card's title names it: no label, no message line, as live. -->
        <v-select v-model="footer" :items="FOOTERS" aria-label="Footer" hide-details />
      </v-card>
    </v-col>
    <v-col cols="12" md="9" class="d-flex flex-column ga-4">
      <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
        <div class="d-flex align-center justify-space-between ga-2">
          <h2 class="mp-section-title">Footer Preview</h2>
          <v-btn variant="outlined">Edit Footer</v-btn>
        </div>
        <v-sheet border rounded="lg" class="mp-card-inset">
          <EmailFooter />
        </v-sheet>
      </v-card>
      <p class="text-body-2 text-medium-emphasis">
        Footer content must have an address tag: <strong>{{ FOOTER_ADDRESS_TAG }}</strong> and an unsubscribe link tag using
        <strong>{{ unsubscribeLink }}</strong> or <strong>{{ unsubscribeUrl }}</strong> or <strong>{{ oneClick }}</strong>.
      </p>
    </v-col>
  </v-row>
</template>
