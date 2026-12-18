<script setup lang="ts">
// "Edit Expiration Date" / "Add Expiration Date", as live (docs/current-app/specs/gift-card-detail.md):
// presets on the left with a check on the chosen one, the "Expires on" field and a calendar on the
// right. Cancel and ✕ close; "done" keeps the choice and closes.
import { computed, ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import { isoDate, SAMPLE_TODAY } from '../../../../kit/seed'

const props = defineProps<{ title: string }>()
const open = defineModel<boolean>({ required: true })
// The chosen date as "YYYY-MM-DD", or '' for no expiration.
const value = defineModel<string>('value', { required: true })

const PRESETS = [
  { key: 'none', label: 'No Expiration', years: 0 },
  { key: '1', label: '1 Year From Now', years: 1 },
  { key: '3', label: '3 Years From Now', years: 3 },
  { key: '5', label: '5 Years From Now', years: 5 },
]

const draft = ref('')
const picked = ref<Date | null>(null)

function fromNow(years: number) {
  return new Date(SAMPLE_TODAY.getFullYear() + years, SAMPLE_TODAY.getMonth(), SAMPLE_TODAY.getDate())
}

watch(open, (isOpen) => {
  if (!isOpen) return
  draft.value = value.value
  picked.value = value.value ? new Date(`${value.value}T00:00:00`) : null
})

const chosenPreset = computed(() => {
  if (!draft.value) return 'none'
  return PRESETS.find((p) => p.years && isoDate(fromNow(p.years)) === draft.value)?.key ?? null
})

function choose(years: number) {
  draft.value = years ? isoDate(fromNow(years)) : ''
  picked.value = years ? fromNow(years) : null
}

function onPick(d: unknown) {
  picked.value = d as Date | null
  draft.value = picked.value ? isoDate(picked.value) : ''
}

function done() {
  value.value = draft.value
  open.value = false
}
</script>

<template>
  <MpDialog v-model="open" :title="props.title" size="lg">
    <div class="cur-expiry">
      <v-list class="cur-expiry__presets" aria-label="Expiration presets">
        <v-list-item
          v-for="preset in PRESETS"
          :key="preset.key"
          :title="preset.label"
          :active="chosenPreset === preset.key"
          @click="choose(preset.years)"
        >
          <template v-if="chosenPreset === preset.key" #append><v-icon size="small">check</v-icon></template>
        </v-list-item>
      </v-list>
      <div class="cur-expiry__pick">
        <v-text-field
          :model-value="draft"
          label="Expires on"
          placeholder="YYYY-MM-DD"
          append-inner-icon="calendar"
          readonly
        />
        <v-date-picker :model-value="picked" hide-header @update:model-value="onPick" />
      </div>
    </div>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="done">done</v-btn>
    </template>
  </MpDialog>
</template>

<style scoped>
.cur-expiry {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: var(--mp-space-16);
  align-items: start;
}

.cur-expiry__presets {
  border: 1px solid var(--border-default);
  border-radius: var(--mp-component-input-radius);
}

.cur-expiry__pick {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}
</style>
