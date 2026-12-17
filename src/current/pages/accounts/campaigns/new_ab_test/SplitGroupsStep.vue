<script setup lang="ts">
// Step 2, Split Groups: its labels read from today's markup, its layout and the Winning Criteria
// texts from the August record. Live's ⓘ list of criteria is the chosen one's own hint. Delete and
// duplicate act on the ticked groups; Send Test waits for a recipient.
import { computed, ref } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { useToast } from '@/composables/useToast'
import AudienceSelect from '../new/email/AudienceSelect.vue'
import SplitGroupCard from './SplitGroupCard.vue'
import { LISTS, NOTICES, TIPS, WINNING_CRITERIA, WINNING_TIP, type AbForm } from './data'

const props = defineProps<{ form: AbForm }>()
const { success } = useToast()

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

const about = computed(() => WINNING_TIP.find((tip) => props.form.criteria?.startsWith(tip.name))?.text)
const hasRecipient = computed(() => props.form.testEmails.length + props.form.testLists.length > 0)
</script>

<template>
  <MpFormGrid>
    <v-select v-model="form.criteria" :items="WINNING_CRITERIA" label="Winning Criteria *" :hint="about" persistent-hint />
    <MpAlert tone="info" live="off">{{ NOTICES.groups }}</MpAlert>

    <div class="d-flex align-center justify-end ga-1">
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

    <MpFormSection title="Send Test" :description="NOTICES.sendTest" />
    <MpFormGrid :cols="2">
      <v-combobox v-model="form.testEmails" :label="`Enter Email (${form.testEmails.length})`" hint="Press Enter after each address" persistent-hint multiple chips closable-chips />
      <AudienceSelect v-model="form.testLists" :items="LISTS" label="Select List" />
    </MpFormGrid>
    <div>
      <v-btn variant="outlined" prepend-icon="send" :disabled="!hasRecipient" @click="success('Test email sent.')">Send Test</v-btn>
    </div>
    <v-switch v-model="form.preSend" label="Pre-Send Calculation" :hint="TIPS.preSend" persistent-hint />
  </MpFormGrid>
</template>
