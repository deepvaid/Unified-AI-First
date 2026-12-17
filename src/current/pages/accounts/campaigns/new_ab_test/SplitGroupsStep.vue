<script setup lang="ts">
// Step 2, Split Groups: its labels read from today's markup, its layout and the Winning Criteria
// texts from the August record. Delete and duplicate act on the ticked groups, in the browser; Send
// Test waits for a recipient. Back returns to step 1; Save, Send Test, Send now and Schedule campaign
// do nothing.
import { computed, ref } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import AudienceSelect from '../new/email/AudienceSelect.vue'
import FieldTip from '../new/email/FieldTip.vue'
import SplitGroupCard from './SplitGroupCard.vue'
import { LISTS, NOTICES, TIPS, WINNING_CRITERIA, WINNING_TIP, type AbForm } from './data'

const props = defineProps<{ form: AbForm }>()
defineEmits<{ back: [] }>()

const ticked = ref<number[]>([])
function setTicked(id: number, on: boolean) {
  ticked.value = on ? [...ticked.value, id] : ticked.value.filter((each) => each !== id)
}
function deleteTicked() {
  props.form.groups = props.form.groups.filter((group) => !ticked.value.includes(group.id))
  ticked.value = []
}
function duplicateTicked() {
  let id = Math.max(0, ...props.form.groups.map((group) => group.id))
  const copies = props.form.groups.filter((group) => ticked.value.includes(group.id)).map((group) => ({ ...group, id: ++id }))
  props.form.groups.push(...copies)
}

const hasRecipient = computed(() => props.form.testEmails.length + props.form.testLists.length > 0)
</script>

<template>
  <h2 class="mp-section-title">Split Groups</h2>

  <MpFormGrid>
    <div class="mp-form-grid__trailing">
      <v-select v-model="form.criteria" :items="WINNING_CRITERIA" label="Winning Criteria *" />
      <FieldTip about="Winning Criteria">
        <p v-for="tip in WINNING_TIP" :key="tip.name"><strong>{{ tip.name }}:</strong> {{ tip.text }}</p>
      </FieldTip>
    </div>
  </MpFormGrid>

  <div class="d-flex flex-column ga-4">
    <div class="d-flex justify-end ga-1">
      <v-btn icon="trash-2" variant="text" :disabled="!ticked.length" aria-label="Delete selected groups" @click="deleteTicked" />
      <v-btn icon="copy" variant="text" :disabled="!ticked.length" aria-label="Duplicate selected groups" @click="duplicateTicked" />
    </div>
    <SplitGroupCard
      v-for="(group, i) in form.groups"
      :key="group.id"
      :group="group"
      :index="i + 1"
      :ticked="ticked.includes(group.id)"
      @update:ticked="setTicked(group.id, $event)"
    />
  </div>

  <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
    <MpFormSection title="Send Test" :description="NOTICES.sendTest" :heading-level="2" />
    <MpFormGrid>
      <div class="mp-form-grid__trailing">
        <v-combobox v-model="form.testEmails" :label="`Enter Email (${form.testEmails.length})`" multiple chips closable-chips />
        <FieldTip about="Enter Email" />
      </div>
      <div class="mp-form-grid__trailing">
        <AudienceSelect v-model="form.testLists" :items="LISTS" label="Select List" />
        <FieldTip about="Select List" />
      </div>
    </MpFormGrid>
    <div>
      <v-btn variant="outlined" :disabled="!hasRecipient">Send Test</v-btn>
    </div>
  </v-card>

  <div class="d-flex align-center ga-1">
    <v-switch v-model="form.preSend" label="Pre-Send Calculation" class="flex-grow-0" />
    <FieldTip about="Pre-Send Calculation" :text="TIPS.preSend" />
  </div>

  <MpAlert tone="info" live="off">{{ NOTICES.groups }}</MpAlert>

  <div class="d-flex flex-wrap ga-2">
    <v-btn variant="outlined" @click="$emit('back')">Back</v-btn>
    <v-btn variant="outlined">Save</v-btn>
    <v-btn variant="outlined">Send now</v-btn>
    <v-btn color="primary" variant="flat">Schedule campaign</v-btn>
  </div>
</template>
