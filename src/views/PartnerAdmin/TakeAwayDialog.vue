<script setup lang="ts">
// Asking to take an app out of the app store, or to suspend a partner: why, what has to change, and whether the stores that
// have it can still use it. A second person approves it; only what cannot wait is done at once. The rules are
// src/partners/approvals.ts.
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import MpDialog from '@/components/MpDialog.vue'
import PartnerLeaveQuestion from '@/components/partners/PartnerLeaveQuestion.vue'
import { useToast } from '@/composables/useToast'
import { TOO_LATE, approveBy, blankFreeze, freezeProblems } from '@/partners/approvals'
import type { PartnerApp } from '@/partners/apps'
import { installsText, storesText, storesWith } from '@/partners/apps'
import type { PartnerCompany } from '@/partners/model'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { calendarDay } from '@/utils/displayDate'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{
  company: PartnerCompany
  /** The app to freeze; without one the partner is to be suspended. */
  app?: PartnerApp
}>()

const router = useRouter()
const toast = useToast()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()

const form = ref(blankFreeze())
const tried = ref(false)
watch(open, () => {
  form.value = blankFreeze()
  tried.value = false
})
const typed = computed(() => open.value && !!(form.value.why.trim() || form.value.fix.trim()))
const problems = computed(() => (tried.value ? freezeProblems(form.value) : {}))
/** The stores that would lose it. One that is frozen and stopped by itself has gone already. */
const apps = computed(() => (props.app ? [props.app] : network.recordOf(props.company.id).apps.filter((app) => !app.frozen?.stops)).filter((app) => storesWith(app)))
const stores = computed(() => apps.value.reduce((total, app) => total + storesWith(app), 0))
const words = computed(() => (props.app
  ? { title: `Ask to freeze ${props.app.name}`, now: 'freeze it now', button: 'Freeze it now', why: 'Orders are marked as shipped twice', fix: 'Mark an order as shipped once' }
  : { title: `Ask to suspend ${props.company.name}`, now: 'suspend it now', button: 'Suspend it now', why: 'Two merchants were promised prices we do not have', fix: 'Take the prices off your website, and tell both merchants' }))
/** What stops for stores, and what that means for them. */
const stop = computed(() => {
  const many = apps.value.length > 1
  const who = many ? 'the stores that have them' : stores.value === 1 ? 'the store that has it' : `the ${storesText(stores.value)} that have it`
  const until = props.app ? 'it is back' : 'it is active again'
  return {
    label: `Also stop ${props.app ? 'it' : many ? `its ${apps.value.length} apps` : apps.value[0]?.name} for ${who}`,
    about: `${many ? `${installsText(stores.value)}. ` : ''}They do not pay until ${until}. If you leave this off, they can ${props.app?.held ? `use it again once ${props.company.name} is active again` : `still use ${many ? 'them' : 'it'}`}.`,
  }
})

/** The request opens where it waits for the second person. */
function ask() {
  tried.value = true
  if (Object.keys(problems.value).length) return
  const id = props.app ? admin.askToFreeze(props.app.id, form.value) : admin.askToSuspend(props.company.id, form.value)
  open.value = false
  if (id) void router.push({ name: 'PartnerAdminApprovals', query: { open: id } })
  else toast.warning(TOO_LATE)
}
</script>

<template>
  <MpDialog v-model="open" :persistent="typed" :title="words.title" subtitle="A second person has to approve it">
    <v-textarea v-model="form.why" label="Why? *" rows="2" auto-grow :placeholder="words.why" :error-messages="problems.why" />
    <v-textarea v-model="form.fix" label="What has to change? *" rows="2" auto-grow :placeholder="words.fix" :hint="`${company.name} reads both`" persistent-hint :error-messages="problems.fix" />
    <p v-if="!app" class="text-body-2 text-medium-emphasis mb-0">Merchants no longer see it, it can send us nothing, and its payouts wait.</p>
    <div class="take-ticks">
      <v-checkbox v-if="stores" v-model="form.stops" hide-details class="take-tick">
        <template #label>
          <span>{{ stop.label }}
            <span class="take-tick__about">{{ stop.about }}</span>
          </span>
        </template>
      </v-checkbox>
      <v-checkbox v-model="form.urgent" hide-details class="take-tick">
        <template #label>
          <span>It cannot wait: {{ words.now }}
            <span class="take-tick__about">A second person still has to approve it, by {{ calendarDay(approveBy({ on: network.today() })) }}.</span>
          </span>
        </template>
      </v-checkbox>
    </div>
    <template #footer>
      <v-btn variant="text" class="text-none" @click="open = false">Cancel</v-btn>
      <v-btn :color="form.urgent ? 'error' : 'primary'" variant="flat" class="text-none" @click="ask">{{ form.urgent ? words.button : 'Ask for approval' }}</v-btn>
    </template>
  </MpDialog>
  <PartnerLeaveQuestion :typed="typed" />
</template>

<style scoped>
.take-ticks {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
}

.take-tick {
  margin-inline-start: calc(-1 * var(--mp-space-10));
}

/* The box stands beside the first line, not in the middle of all of them. */
.take-tick :deep(.v-selection-control) {
  align-items: start;
}

.take-tick :deep(.v-label) {
  padding-top: calc((var(--v-selection-control-size) - 1lh) / 2);
  opacity: 1;
  text-wrap: pretty;
  white-space: normal;
}

.take-tick__about {
  display: block;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}
</style>
