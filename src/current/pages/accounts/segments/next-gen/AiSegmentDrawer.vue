<script setup lang="ts">
// Build Segments with AI, as live (docs/current-app/specs/segment-builder.md › "Build with AI"): the
// intro and Learn More, the open "Describe Segment Rule or Select Prompt*" panel (Segment Prompts, the
// rule field with its 0/1000 count, Preview Rule and Generate) and the closed "Preview Segment Rule"
// panel. Segment Prompts fills the field; the unverified preview and generation actions stay disabled.
import { ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import { mp_component_menu_panelMaxHeight } from '@/design-tokens/generated/tokens'
import { SEGMENT_PROMPTS } from './data'

const open = defineModel<boolean>({ required: true })
const MAX_RULE = 1000
const panel = ref<string | undefined>('describe')
const rule = ref<string | null>(null)
const promptsOpen = ref(false)
const input = ref<{ focus(): void }>()
const withinMax = (value: string | null) => (value ?? '').length <= MAX_RULE || `At most ${MAX_RULE} characters`

watch(open, (isOpen) => {
  if (isOpen) return
  panel.value = 'describe'
  rule.value = null
  promptsOpen.value = false
})
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Build Segments with AI" size="lg">
    <p>
      This feature uses natural language processing to build segments using human readable sentence structure.
      This currently supports a limited set of records -
      <a class="mp-link" href="#" @click.prevent>Learn More</a>
    </p>

    <v-expansion-panels v-model="panel" variant="accordion">
      <v-expansion-panel value="describe">
        <v-expansion-panel-title class="font-weight-bold">Describe Segment Rule or Select Prompt*</v-expansion-panel-title>
        <v-expansion-panel-text>
          <div class="cur-ai__describe">
            <v-btn variant="outlined" prepend-icon="refresh-cw" class="align-self-end" :aria-expanded="promptsOpen" @click="input?.focus(); promptsOpen = true">
              Segment Prompts
            </v-btn>
            <v-combobox
              ref="input"
              v-model="rule"
              v-model:menu="promptsOpen"
              :menu-props="{ maxHeight: mp_component_menu_panelMaxHeight }"
              :items="SEGMENT_PROMPTS"
              no-filter
              label="Segment Rule*"
              menu-icon=""
              append-inner-icon="search"
              counter="1000"
              maxlength="1000"
              persistent-counter
              :rules="[withinMax]"
            >
              <template #item="{ props, item }">
                <v-list-item v-bind="props">
                  <template #title><span class="text-wrap">{{ item.title }}</span></template>
                </v-list-item>
              </template>
            </v-combobox>
            <div class="d-flex flex-wrap ga-3">
              <v-btn variant="outlined" disabled>Preview Rule</v-btn>
              <v-btn variant="outlined" disabled>Generate</v-btn>
            </div>
          </div>
        </v-expansion-panel-text>
      </v-expansion-panel>
      <v-expansion-panel value="preview">
        <v-expansion-panel-title readonly class="font-weight-bold">Preview Segment Rule</v-expansion-panel-title>
      </v-expansion-panel>
    </v-expansion-panels>
  </MpDrawerWrapper>
</template>

<style scoped>
.cur-ai__describe {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}
</style>
