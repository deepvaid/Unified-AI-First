<script setup lang="ts">
// User Profile › Preferences (also the avatar menu's Timezone row): Default Account with its ⓘ and the
// "Time:" line, Timezone, then the Notification, Subscription and Maropost Labs switches, all off, and
// Save Changes, off until something changes. Live's ⓘ tooltip was not captured, so none is drawn.
import { computed, reactive, ref } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { ACCOUNTS, DEFAULT_TIMEZONE, SWITCH_GROUPS, TIMEZONES, TIME_NOW } from './data'

const initial = () => ({
  account: ACCOUNTS[0]!,
  timezone: DEFAULT_TIMEZONE,
  switches: Object.fromEntries(SWITCH_GROUPS.flatMap((g) => g.switches.map((s) => [s.key, false]))) as Record<string, boolean>,
})

const form = reactive(initial())
const saved = ref(JSON.stringify(initial()))
const changed = computed(() => JSON.stringify(form) !== saved.value)
function save() {
  saved.value = JSON.stringify(form)
}
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-6">
    <MpFormSection title="Default Account" description="Choose the default account at launch when you login to Maropost Cloud.">
      <MpFormGrid :cols="2">
        <MpFormGrid>
          <div class="mp-form-grid__trailing">
            <v-select v-model="form.account" :items="ACCOUNTS" label="Select Default Account" />
            <span class="d-flex align-center justify-center">
              <v-icon icon="info" size="20" class="text-medium-emphasis" aria-hidden="true" />
            </span>
          </div>
        </MpFormGrid>
      </MpFormGrid>
      <p class="text-body-2"><span class="font-weight-bold">Time:</span> {{ TIME_NOW }}</p>
    </MpFormSection>

    <MpFormSection title="Timezone" description="Choose timezone to display date and time in Maropost Cloud.">
      <MpFormGrid :cols="2">
        <v-select v-model="form.timezone" :items="TIMEZONES" label="Select Timezone" />
      </MpFormGrid>
    </MpFormSection>

    <MpFormSection v-for="group in SWITCH_GROUPS" :key="group.title" :title="group.title" :description="group.description">
      <div class="d-flex flex-column ga-3">
        <v-switch v-for="item in group.switches" :key="item.key" v-model="form.switches[item.key]" class="pref-switch">
          <template #label>
            <span class="d-flex flex-column ga-1">
              <span class="text-body-1">{{ item.title }}</span>
              <span class="text-body-2 text-medium-emphasis">{{ item.description }}</span>
            </span>
          </template>
        </v-switch>
      </div>
    </MpFormSection>

    <div>
      <v-btn color="primary" variant="flat" :disabled="!changed" @click="save">Save Changes</v-btn>
    </div>
  </v-card>
</template>

<style scoped>
/* Live's switch hangs at the top of its title and description. */
.pref-switch :deep(.v-selection-control) {
  align-items: flex-start;
}
</style>
