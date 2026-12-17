<script setup lang="ts">
// Apps (Integrations) — live /accounts/:accountId/integrations (docs/current-app/specs/apps.md).
// An older page: a plain title, two lines of copy, and ten cards that are each the click target.
// No card opens anything in the spec, so none links yet.
import CurPage from '../../../kit/CurPage.vue'
import { appCards } from './data'
</script>

<template>
  <CurPage title="Integrations">
    <p class="text-body-1">
      Sync your customers, orders, and products so that you can automate email flows, build targeted customer segments, and more.
    </p>
    <p class="text-body-1">
      Integrate your data from sources below. Learn more about Maropost Integrations on our
      <a class="mp-link" href="#help-centre" @click.prevent>Help Centre</a>
    </p>
    <div class="cur-app-grid">
      <v-card v-for="app in appCards" :key="app.name" flat border rounded="lg" class="mp-card-inset cur-app-card">
        <h2 class="text-subtitle-1 font-weight-bold">{{ app.name }}</h2>
        <p class="text-body-2 text-medium-emphasis">{{ app.description }}</p>
      </v-card>
    </div>
  </CurPage>
</template>

<style scoped>
.cur-app-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mp-space-16);
}

.cur-app-card {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-4);
}
</style>
