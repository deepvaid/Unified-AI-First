<script setup lang="ts">
// A theme colour: its hex in a field, with a well that shows it and opens the colour picker.
const model = defineModel<string>({ required: true })
defineProps<{ label: string }>()
const HEX = /^#[0-9a-f]{6}$/i
</script>

<template>
  <v-text-field
    :model-value="model"
    :label="label"
    maxlength="7"
    spellcheck="false"
    :rules="[(v: string) => HEX.test(v) || 'Use a hex colour, such as #1F5FB8']"
    @update:model-value="(v: string) => { if (HEX.test(v)) model = v }"
  >
    <template #prepend-inner>
      <v-menu :close-on-content-click="false" location="bottom start">
        <template #activator="{ props: activator }">
          <button v-bind="activator" type="button" class="color-well" :style="{ background: model }" :aria-label="`Choose ${label}`" />
        </template>
        <v-color-picker :model-value="model" mode="hex" hide-inputs @update:model-value="(v: string) => (model = v)" />
      </v-menu>
    </template>
  </v-text-field>
</template>

<style scoped>
.color-well {
  width: var(--mp-space-20);
  height: var(--mp-space-20);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-full);
}

.color-well:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}
</style>
