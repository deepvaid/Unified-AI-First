<script setup lang="ts">
// The Add User drawer (live "Invite"): an email, then Access & Permissions in five tabs, each a panel
// of switch rows with their radios or checkboxes. Nothing is invited; Save only closes it.
import { computed, reactive, ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { permissionTabs } from './data'

const open = defineModel<boolean>({ required: true })

const tab = ref('general')
const email = ref('')
const valid = computed(() => /^\S+@\S+\.\S+$/.test(email.value.trim()))

const tabs = permissionTabs.map((t) => ({ label: t.label, key: t.key }))
const current = computed(() => permissionTabs.find((t) => t.key === tab.value)!)

// Every switch, radio group and checkbox group keeps its own value, keyed by tab and row.
const rowOn = reactive<Record<string, boolean>>({})
const choice = reactive<Record<string, string>>({})
const checked = reactive<Record<string, string[]>>({})
const master = reactive<Record<string, boolean>>({})

function reset() {
  tab.value = 'general'
  email.value = ''
  for (const t of permissionTabs) {
    master[t.key] = t.master?.on ?? false
    for (const r of t.rows) {
      const k = `${t.key}:${r.label}`
      rowOn[k] = false
      if (r.options?.kind === 'radio') choice[k] = r.options.selected[0]!
      if (r.options?.kind === 'check') checked[k] = [...r.options.selected]
    }
  }
}
reset()
watch(open, (v) => { if (v) reset() })

const key = (row: { label: string }) => `${tab.value}:${row.label}`
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Add User" size="lg">
    <v-text-field v-model="email" label="Email *" type="email" />
    <MpFormSection title="Access & Permissions" />
    <MpFilterTabs v-model="tab" :tabs="tabs" ariaLabel="Access and permissions" />

    <v-card flat border rounded="lg" class="mp-card-inset add-user__panel">
      <div v-if="current.master" class="d-flex align-center ga-4 add-user__master">
        <v-switch v-model="master[current.key]" :label="master[current.key] ? 'On' : 'Off'" hide-details inset />
        <span class="flex-grow-1 text-center text-body-2 font-weight-medium">{{ current.master.label }}</span>
      </div>
      <div v-for="row in current.rows" :key="row.label" class="add-user__row">
        <v-switch v-model="rowOn[key(row)]" :label="row.label" hide-details inset class="add-user__switch" />
        <template v-if="row.options">
          <v-radio-group v-if="row.options.kind === 'radio'" v-model="choice[key(row)]" hide-details>
            <v-radio v-for="c in row.options.choices" :key="c" :label="c" :value="c" />
          </v-radio-group>
          <template v-else>
            <v-checkbox
              v-for="c in row.options.choices" :key="c" v-model="checked[key(row)]"
              :label="c" :value="c" hide-details density="compact"
            />
          </template>
        </template>
      </div>
      <router-link v-if="current.key === 'general'" class="mp-link" to="#">Privacy Policy</router-link>
    </v-card>

    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!valid" @click="open = false">Save</v-btn>
    </template>
  </MpDrawerWrapper>
</template>

<style scoped>
.add-user__panel {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
}
.add-user__row {
  display: flex;
  flex-direction: column;
  border-bottom: 1px solid var(--mp-color-border, rgba(0, 0, 0, 0.12));
  padding-bottom: var(--mp-space-8);
}
.add-user__row:last-of-type {
  border-bottom: 0;
}
.add-user__switch :deep(.v-label) {
  flex: 1 1 auto;
  font-weight: 500;
}
</style>
