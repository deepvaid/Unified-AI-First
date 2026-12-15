<script setup lang="ts">
// The Filters drawer, as live (docs/current-app/specs/tickets.md › Filters): Ticket (status,
// priority and channel chips, type and tags), People (agent, contact, group) and Activity (created,
// read status); Clear all, Save as view, and Apply, which waits for a change.
import { computed, ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import {
  AGENTS, CHANNELS, CONTACTS, CREATED, GROUPS, PRIORITIES, READ, STATUSES, TAGS, TYPES,
  emptyFilters, sameFilters, type TicketFilters,
} from './data'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{ applied: TicketFilters; where: string }>()
const emit = defineEmits<{ apply: [filters: TicketFilters] }>()

const working = ref<TicketFilters>(emptyFilters())
const copy = (f: TicketFilters): TicketFilters => JSON.parse(JSON.stringify(f))

// Opening shows what is applied.
watch(open, (isOpen) => {
  if (isOpen) working.value = copy(props.applied)
})

const changed = computed(() => !sameFilters(working.value, props.applied))

const toggles = [
  { key: 'status', label: 'Status', options: STATUSES },
  { key: 'priority', label: 'Priority', options: PRIORITIES },
  { key: 'channel', label: 'Channel', options: CHANNELS },
] as const

function apply() {
  emit('apply', copy(working.value))
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Filters" :subtitle="`In ${where}. Status stays on the tabs above the list.`" size="sm">
    <MpFormSection title="Ticket">
      <MpFormGrid>
        <MpFormField v-for="group in toggles" :key="group.key" :label="group.label">
          <template #default="{ labelId }">
            <v-chip-group v-model="working[group.key]" multiple column color="primary" :aria-labelledby="labelId">
              <v-chip v-for="option in group.options" :key="option" :value="option" variant="outlined" filter>{{ option }}</v-chip>
            </v-chip-group>
          </template>
        </MpFormField>
        <v-select v-model="working.type" :items="TYPES" label="Type" placeholder="Any type" multiple chips closable-chips clearable />
        <v-select v-model="working.tags" :items="TAGS" label="Tags" placeholder="Any tag" multiple chips closable-chips clearable />
      </MpFormGrid>
    </MpFormSection>

    <MpFormSection title="People">
      <MpFormGrid>
        <v-autocomplete v-model="working.agent" :items="AGENTS" label="Agent" placeholder="Anyone" clearable />
        <v-autocomplete v-model="working.contact" :items="CONTACTS" label="Contact" placeholder="Contacts" clearable />
        <MpFormField label="Group">
          <template #default="{ labelId }">
            <v-chip-group v-model="working.group" multiple column color="primary" :aria-labelledby="labelId">
              <v-chip v-for="option in GROUPS" :key="option" :value="option" variant="outlined" filter>{{ option }}</v-chip>
            </v-chip-group>
          </template>
        </MpFormField>
      </MpFormGrid>
    </MpFormSection>

    <MpFormSection title="Activity">
      <MpFormGrid>
        <MpFormField label="Created">
          <template #default="{ labelId }">
            <v-chip-group v-model="working.created" mandatory column color="primary" :aria-labelledby="labelId">
              <v-chip v-for="option in CREATED" :key="option" :value="option" variant="outlined">{{ option }}</v-chip>
            </v-chip-group>
          </template>
        </MpFormField>
        <MpFormField label="Read status">
          <template #default="{ labelId }">
            <v-chip-group v-model="working.read" mandatory column color="primary" :aria-labelledby="labelId">
              <v-chip v-for="option in READ" :key="option" :value="option" variant="outlined">{{ option }}</v-chip>
            </v-chip-group>
          </template>
        </MpFormField>
      </MpFormGrid>
    </MpFormSection>

    <template #footerStart>
      <v-btn variant="text" @click="working = emptyFilters()">Clear all</v-btn>
    </template>
    <template #footer>
      <v-btn variant="outlined">Save as view</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!changed" @click="apply">Apply</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
