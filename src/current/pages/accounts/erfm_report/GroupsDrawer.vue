<script setup lang="ts">
// The Groups drawer, as live (docs/current-app/specs/erfm-report.md › GROUPS): "Rename the groups
// here.", one field per group labelled with its default name, then Cancel, Reset and Save. Reset puts
// the default names back; Save is off until a name changes. The messages are live's own.
import { computed, ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { DEFAULT_GROUPS } from './data'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{ names: string[] }>()
const emit = defineEmits<{ save: [names: string[]] }>()

const draft = ref<string[]>([...props.names])
watch(open, (isOpen) => {
  if (isOpen) draft.value = [...props.names]
})

const EMOJI = /\p{Extended_Pictographic}/u
function rules(index: number) {
  return [
    (v: string) => !!v.trim() || 'Group name is required',
    (v: string) => !draft.value.some((other, i) => i !== index && other.trim().toLowerCase() === v.trim().toLowerCase()) || 'Group name already exists',
    (v: string) => !EMOJI.test(v) || 'You cannot use emojis in this field.',
  ]
}

const valid = computed(() => draft.value.every((name, i) => rules(i).every((rule) => rule(name) === true)))
const changed = computed(() => draft.value.some((name, i) => name !== props.names[i]))

function reset() {
  draft.value = [...DEFAULT_GROUPS]
}
function save() {
  emit('save', draft.value.map((name) => name.trim()))
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Groups">
    <p class="text-body-2">Rename the groups here.</p>
    <MpFormGrid>
      <v-text-field
        v-for="(group, i) in DEFAULT_GROUPS"
        :key="group"
        v-model="draft[i]"
        :label="group"
        :rules="rules(i)"
      />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn variant="outlined" @click="reset">Reset</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!changed || !valid" @click="save">Save</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
