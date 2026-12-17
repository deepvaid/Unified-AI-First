<script setup lang="ts">
// Google Analytics — live …/integrations/google-analytics (docs/current-app/specs/store-admin.md). Connect
// does nothing here: the replica holds no accounts.
import { ref } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import CurPage from '../../../../../../kit/CurPage.vue'
import { useStorePage } from '../../../../../../kit/useStorePage'

const { at } = useStorePage()
const id = ref('')
</script>

<template>
  <CurPage title="Connect New Google Analytics Account" eyebrow="Integrations · Google Analytics" :back-to="at('integrations')">
    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpFormGrid>
        <p class="text-body-2">To connect your Google Analytics account, enter your measurement ID here. You can find your measurement ID in your Google Analytics settings.</p>
        <v-text-field v-model="id" label="Measurement ID" placeholder="G-XXXXXXXXXX" />
        <div class="d-flex ga-2">
          <v-btn variant="outlined" :to="at('integrations')">Cancel</v-btn>
          <v-btn color="primary" variant="flat" :disabled="!id.trim()">Connect</v-btn>
        </div>
      </MpFormGrid>
    </v-card>
  </CurPage>
</template>
