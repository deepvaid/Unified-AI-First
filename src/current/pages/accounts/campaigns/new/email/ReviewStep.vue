<script setup lang="ts">
// Review, still step 4 (from the September record): sections split by rules, each with a pencil that
// goes back to its step.
import { computed } from 'vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import EmailPreview from '../../../contents/[contentId]/EmailPreview.vue'
import { LANGUAGE_CODE, LIST_OPTIONS, NOW_TEXT, SEGMENT_OPTIONS, TABLE_OPTIONS, type Option, type Screen, type WizardForm } from './data'

const props = defineProps<{ form: WizardForm }>()
defineEmits<{ go: [screen: Screen] }>()

const sendNow = computed(() => props.form.method === 'Send Now')

/** A label and its value; a list of values shows as chips. */
type Pair = [label: string, value: string | string[]]

const sections = computed<{ title: string; screen: Screen; pairs: Pair[] }[]>(() => {
  const f = props.form
  const chosen = (options: Option[], ids: string[]) => options.filter((option) => ids.includes(option.value)).map((option) => option.title)
  const lists = chosen(LIST_OPTIONS, f.lists)
  const segments = chosen(SEGMENT_OPTIONS, f.segments)
  const tables = chosen(TABLE_OPTIONS, f.tables)
  const dayAndTime = sendNow.value
    ? NOW_TEXT
    : f.method === 'Recurring'
      ? (f.recurrence === 'week' ? f.weekTime : f.repeatTime)
      : [f.date.split('-').reverse().join('/'), f.time].filter(Boolean).join(' ')
  return [
    { title: 'Content', screen: 'content', pairs: [['Content Name', f.content ?? ''], ['Email Preview Link', f.previewLink ? 'YES' : 'NO']] },
    { title: 'Campaign Details', screen: 'details', pairs: [['Campaign Name', f.name], ['Subject', f.subject]] },
    { title: 'Contacts', screen: 'contacts', pairs: [
      ...(lists.length ? [['Select Lists', lists] as Pair] : []),
      ...(segments.length ? [['Select Segments', segments] as Pair] : []),
      ...(tables.length ? [['Select Tables', tables] as Pair] : []),
      ['From Name', f.sender.fromName],
      ['From Email', f.sender.fromEmail],
      ['Reply to', f.sender.replyTo],
      ['Language', LANGUAGE_CODE[f.sender.language] ?? ''],
      ['Address', f.sender.address],
    ] },
    { title: 'Schedule', screen: 'schedule', pairs: [['Schedule with', f.method ?? ''], ['Day and Time', dayAndTime]] },
  ]
})
</script>

<template>
  <template v-for="(section, index) in sections" :key="section.title">
    <v-divider v-if="index > 0" class="my-6" />
    <section>
      <MpSectionHeader :title="section.title">
        <template #actions>
          <v-btn icon="pencil" variant="text" size="small" :aria-label="`Edit ${section.title}`" @click="$emit('go', section.screen)" />
        </template>
      </MpSectionHeader>
      <dl class="mp-label-value">
        <div v-for="[label, value] in section.pairs" :key="label">
          <dt>{{ label }}</dt>
          <dd v-if="Array.isArray(value)" class="d-flex flex-wrap ga-1">
            <v-chip v-for="item in value" :key="item" size="small">{{ item }}</v-chip>
          </dd>
          <dd v-else>{{ value }}</dd>
        </div>
      </dl>
      <EmailPreview v-if="section.screen === 'content' && form.content" class="mt-6" />
    </section>
  </template>
</template>
