<script setup lang="ts">
// The Library tab of a template chooser (Landing Pages and Email Content share it): Categories with
// Clear All over collapsible checkbox cards (one open at a time), then the Blank Template card and the
// template cards. Live's cards are pictures with no caption; each holds a placeholder here.
import { ref } from 'vue'

defineProps<{
  groups: { title: string; options: string[] }[]
  templates: string[]
}>()

const open = ref<number | undefined>(undefined)
const ticked = ref<string[]>([])
</script>

<template>
  <div class="cur-library">
    <aside class="cur-library__categories" aria-label="Categories">
      <div class="d-flex align-center justify-space-between mb-4">
        <h3 class="text-h6">Categories</h3>
        <v-btn variant="text" size="small" @click="ticked = []">Clear All</v-btn>
      </div>
      <v-expansion-panels v-model="open" variant="accordion">
        <v-expansion-panel v-for="(group, index) in groups" :key="group.title" :value="index" :title="group.title">
          <v-expansion-panel-text>
            <v-checkbox
              v-for="option in group.options"
              :key="option"
              v-model="ticked"
              :value="`${group.title}:${option}`"
              :label="option"
            />
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>
    </aside>

    <div class="cur-library__cards">
      <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column align-center ga-3 text-center">
        <v-avatar size="80" color="surface-variant" variant="tonal"><v-icon size="32">image</v-icon></v-avatar>
        <h3 class="text-h6">Blank Template</h3>
        <p class="text-medium-emphasis">Start from scratch</p>
        <v-btn color="primary" variant="flat" prepend-icon="pencil">Start Designing</v-btn>
      </v-card>
      <v-card v-for="name in templates" :key="name" flat border rounded="lg" class="cur-library__card" :aria-label="name">
        <v-skeleton-loader type="image" boilerplate aria-hidden="true" />
        <div class="mp-card-inset text-body-2 font-weight-medium">{{ name }}</div>
      </v-card>
    </div>
  </div>
</template>

<style scoped>
.cur-library {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 3fr);
  gap: var(--mp-space-24);
  align-items: start;
}

.cur-library__cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mp-space-16);
  align-items: start;
}

.cur-library__card {
  cursor: pointer;
}
</style>
