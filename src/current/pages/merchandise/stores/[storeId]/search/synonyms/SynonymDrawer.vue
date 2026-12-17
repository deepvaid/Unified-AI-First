<script setup lang="ts">
// Add or edit a synonym (docs/current-app/specs/merchandising-unified.md › Synonyms): its type, its
// queries and, one way, the lead words they are read as. Live's three fields are named by their
// prompts ("Select type", "Type a query", "Type the lead word"); here they carry the table's column
// names as labels and the prompts as placeholders. Save says what is missing in live's words.
import { computed, ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { SYNONYM_TYPES, synonymErrors, type Synonym, type SynonymType } from './data'

export type SynonymDraft = Pick<Synonym, 'type' | 'queries' | 'leadsTo'>

const open = defineModel<boolean>({ required: true })
const props = defineProps<{
  /** The synonym being edited; none when one is being added. */
  row: Synonym | null
}>()
const emit = defineEmits<{ save: [draft: SynonymDraft] }>()

const TYPES: string[] = [...SYNONYM_TYPES]
const type = ref<string | null>(null)
const queries = ref<string[]>([])
const leadsTo = ref<string[]>([])
/** Nothing is called wrong before Save is tried. */
const tried = ref(false)

watch(open, (isOpen) => {
  if (!isOpen) return
  type.value = props.row?.type ?? null
  queries.value = [...(props.row?.queries ?? [])]
  leadsTo.value = [...(props.row?.leadsTo ?? [])]
  tried.value = false
})

const words = (typed: string[]) => [...new Set(typed.map((word) => word.trim()).filter(Boolean))]
const draft = computed(() => ({ type: type.value, queries: words(queries.value), leadsTo: words(leadsTo.value) }))
const errors = computed(() => synonymErrors(draft.value))

function save() {
  tried.value = true
  if (errors.value.type || errors.value.queries || errors.value.leadsTo) return
  const oneWay = draft.value.type === 'One way'
  emit('save', { type: draft.value.type as SynonymType, queries: draft.value.queries, leadsTo: oneWay ? draft.value.leadsTo : [] })
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" :title="row ? 'Edit Synonym' : 'Add Synonym'" size="md">
    <MpFormGrid>
      <v-select v-model="type" :items="TYPES" label="Type *" placeholder="Select type" :error-messages="tried ? errors.type : ''" />
      <v-combobox v-model="queries" label="Queries *" placeholder="Type a query" multiple chips closable-chips :error-messages="tried ? errors.queries : ''" />
      <v-combobox
        v-if="type === 'One way'"
        v-model="leadsTo"
        label="Leads To *"
        placeholder="Type the lead word"
        multiple
        chips
        closable-chips
        :error-messages="tried ? errors.leadsTo : ''"
      />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
