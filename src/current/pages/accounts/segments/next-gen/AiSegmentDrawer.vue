<script setup lang="ts">
// Build Segments with AI, as live (docs/current-app/specs/segment-builder.md › "Build with AI"): the
// intro and Learn More, the open "Describe Segment Rule or Select Prompt*" panel (Segment Prompts, the
// rule field with its 0/1000 count, Preview Rule and Generate) and the closed "Preview Segment Rule"
// panel. Segment Prompts drops its list under the field; a prompt fills the field. Nothing runs:
// Preview Rule and Generate wake up when there is a rule and do nothing, and the preview panel, never
// opened live, does not open.
import { ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import { SEGMENT_PROMPTS } from './data'

const open = defineModel<boolean>({ required: true })
const MAX_RULE = 1000
const panel = ref<string | undefined>('describe')
const rule = ref<string | null>(null)
const promptsOpen = ref(false)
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
            <v-btn variant="outlined" prepend-icon="refresh-cw" class="align-self-end" @click="promptsOpen = !promptsOpen">
              Segment Prompts
            </v-btn>
            <v-combobox
              v-model="rule"
              v-model:menu="promptsOpen"
              :items="SEGMENT_PROMPTS"
              label="Segment Rule*"
              menu-icon=""
              append-inner-icon="search"
              counter="1000"
              maxlength="1000"
              :rules="[withinMax]"
            />
            <div class="d-flex ga-3">
              <v-btn variant="outlined" :disabled="!rule">Preview Rule</v-btn>
              <v-btn variant="outlined" :disabled="!rule">Generate</v-btn>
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
