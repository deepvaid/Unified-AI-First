<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PartnerFormDrawer from './PartnerFormDrawer.vue'
import { useDrawerGuard } from '@/composables/useDrawerGuard'
import { APPLICANT_INDUSTRIES } from '@/partners/applications'
import { INDUSTRIES } from '@/partners/profile'
import type { PartnerTheme, ThemeForm } from '@/partners/themes'
import { blankTheme, newest, nextVersion, themeProblems } from '@/partners/themes'

// Sending a theme to Maropost: a new one, or a new version of one that is there. Only the file's name and size are
// kept.

const props = defineProps<{
  /** The theme that gets a new version; none for a new theme. */
  theme?: PartnerTheme
  themes: PartnerTheme[]
  /** Why it cannot be sent at the moment. */
  blocked?: string
}>()
const emit = defineEmits<{ send: [form: ThemeForm] }>()
const open = defineModel<boolean>({ required: true })

const form = ref<ThemeForm>(blankTheme())
const file = ref<File | File[] | null>(null)
const tried = ref(false)
watch(open, (now) => {
  if (!now) return
  form.value = { ...blankTheme(), version: props.theme ? nextVersion(newest(props.theme).version) : '1.0.0' }
  file.value = null
  tried.value = false
}, { flush: 'sync' }) // before the guard remembers the form as it opens
const { dirty } = useDrawerGuard(open, () => form.value)
watch(file, (picked) => {
  const one = Array.isArray(picked) ? picked[0] : picked
  form.value.file = one ? { name: one.name, size: one.size } : null
})
const problems = computed(() => (tried.value ? themeProblems(form.value, props.themes, props.theme) : {}))
const industries = [...new Set([...INDUSTRIES, ...APPLICANT_INDUSTRIES.slice(-1)])]

function send() {
  tried.value = true
  if (Object.keys(problems.value).length) return
  tried.value = false
  open.value = false
  emit('send', { ...form.value })
}
</script>

<template>
  <PartnerFormDrawer v-model="open" :typed="dirty" :title="theme ? `New version of ${theme.name}` : 'Send in a theme'" subtitle="A person at Maropost tries it in a sandbox store before any merchant sees it">
    <template v-if="!theme">
      <v-text-field v-model="form.name" label="Name *" placeholder="Harbourlight" :error-messages="problems.name" />
      <v-select :model-value="form.industry || null" :items="industries" label="Made for *" placeholder="Choose" :error-messages="problems.industry" @update:model-value="form.industry = $event ?? ''" />
      <v-text-field v-model="form.summary" label="In one line *" placeholder="Calm pages for furniture and plants" counter="80" maxlength="80" :error-messages="problems.summary" />
    </template>
    <v-text-field v-model="form.version" label="Version *" placeholder="1.0.0" :hint="theme ? `The last one is ${newest(theme).version}` : undefined" :persistent-hint="!!theme" :error-messages="problems.version" />
    <v-file-input v-model="file" label="Theme file *" accept=".zip" prepend-icon="" prepend-inner-icon="file-archive" show-size hint="A ZIP file, up to 100 MB" persistent-hint :error-messages="problems.file" />
    <v-textarea v-model="form.notes" :label="theme ? 'What is new? *' : 'Anything the reviewer should know?'" rows="3" placeholder="A recipe page, and a menu that stays in view on a phone" :error-messages="problems.notes" />
    <template #footer="{ cancel }">
      <span v-if="blocked" class="text-body-2 text-medium-emphasis me-auto">{{ blocked }}</span>
      <v-btn variant="text" class="text-none" @click="cancel">Cancel</v-btn>
      <v-btn color="primary" variant="flat" class="text-none" :disabled="!!blocked" @click="send">Send for review</v-btn>
    </template>
  </PartnerFormDrawer>
</template>
