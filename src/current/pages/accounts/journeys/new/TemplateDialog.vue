<script setup lang="ts">
// A template's dialog on Journey Selection (docs/current-app/specs/journey-selection.md, "Template
// dialog"): the template's name, its flow edge to edge, its description, and Create. Create hands
// the template to the wizard; ✕, Esc or the scrim close it.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import MpDialog from '@/components/MpDialog.vue'
import { cur } from '../../../../paths'
import TemplateFlow from './TemplateFlow.vue'
import { TEMPLATE_DETAILS, type JourneyOption } from './data'
import { FLOWS } from './flows'

const props = defineProps<{
  template: JourneyOption
}>()

const open = defineModel<boolean>({ required: true })
const emit = defineEmits<{ create: [] }>()

const route = useRoute()
const recommendationsPath = cur(`/accounts/${String(route.params.accountId)}/product_recommendations`)

const flow = computed(() => FLOWS[props.template.slug]!)
const paragraphs = computed(() => TEMPLATE_DETAILS[props.template.slug] ?? [])
</script>

<template>
  <MpDialog v-model="open" :title="template.title" size="lg" flush>
    <TemplateFlow :flow="flow" :title="template.title" />

    <div class="cur-template-dialog__text text-body-2 text-medium-emphasis">
      <p v-for="(paragraph, i) in paragraphs" :key="i">
        <template v-for="(line, j) in paragraph.lines" :key="j"><br v-if="j" />{{ line }}</template>
        <template v-if="paragraph.link">
          {{ ' ' }}
          <router-link v-if="paragraph.link.to === 'recommendations'" class="mp-link text-decoration-underline" :to="recommendationsPath">{{ paragraph.link.label }}</router-link>
          <!-- Live's link goes to the help site, outside /current: it keeps its look and goes nowhere. -->
          <button v-else type="button" class="mp-link text-decoration-underline">{{ paragraph.link.label }}</button>
        </template>
      </p>
    </div>

    <template #footer>
      <v-btn color="primary" variant="flat" @click="emit('create')">Create</v-btn>
    </template>
  </MpDialog>
</template>

<style scoped>
.cur-template-dialog__text {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
  padding: var(--mp-component-dialog-padding);
}
</style>
