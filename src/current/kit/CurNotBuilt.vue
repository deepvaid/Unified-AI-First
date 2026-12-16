<script setup lang="ts">
// Where a replica address lands before its screen is redrawn: every live menu item has one, so the
// menu never leads nowhere.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import { livePathOf } from '../paths'

const route = useRoute()
const title = computed(() => route.meta.current?.title ?? 'Not rebuilt yet')
const livePath = computed(() => livePathOf(route.path))
</script>

<template>
  <div class="d-flex flex-column ga-4">
    <MpPageHeader :title="title" />
    <v-card flat border rounded="lg">
      <MpEmptyState
        icon="hammer"
        title="Not rebuilt yet"
        :description="`This screen of the current app has not been redrawn in the new design system yet. Live address: ${livePath}`"
        :heading-level="2"
      />
    </v-card>
  </div>
</template>
