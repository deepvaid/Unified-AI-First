<script setup lang="ts">
// Get Started with Maropost — live /accounts/:accountId/onboarding (docs/current-app/specs/onboarding.md),
// the page the sidebar's "Get Started 7/16" pill opens. A narrow centred column: the title, the
// progress card, then each group's eyebrow over its sections, each section a checklist card whose
// first step to do is open on load, then the Help Center line. Done steps carry no body and do not
// open. Where the buttons and links lead was not captured, so they do nothing.
import { ref } from 'vue'
import MpChecklist, { type ChecklistGroup } from '@/components/MpChecklist.vue'
import MpProgressCard from '@/components/MpProgressCard.vue'
import GetStarted from '@/views/GetStarted.vue'
import CurPage from '../../../kit/CurPage.vue'
import { useTrialAccount } from '../../../kit/trialAccount'
import { ONBOARDING, type OnboardingStep } from './data'

// An account someone signed up for has setup steps of its own: the target app's page has them.
const { account } = useTrialAccount()

const sections = ONBOARDING.flatMap((group) => group.sections)
const steps = sections.flatMap((section) => section.steps)
const STEP = new Map(steps.map((step) => [step.id, step]))
const stepOf = (id: string): OnboardingStep => STEP.get(id)!

const done = steps.filter((step) => step.done).length
const total = steps.length

/** Each section as the checklist draws it: one group, its steps as tasks. */
const CHECKLIST: Record<string, ChecklistGroup[]> = Object.fromEntries(
  sections.map((section) => [section.id, [{
    id: section.id,
    title: section.title,
    tasks: section.steps.map((step) => ({
      id: step.id,
      title: step.title,
      state: step.done ? 'done' as const : 'todo' as const,
      description: step.text,
    })),
  }]]),
)

// The first step to do in each section is open on load, as live.
const open = ref<Record<string, string | null>>(
  Object.fromEntries(sections.map((section) => [section.id, section.steps.find((step) => !step.done)?.id ?? null])),
)

function setOpen(sectionId: string, id: string | null) {
  if (id && stepOf(id).done) return
  open.value[sectionId] = id
}
</script>

<template>
  <GetStarted v-if="account" />
  <div v-else class="cur-onboarding">
    <CurPage title="Get Started with Maropost" subtitle="Complete the steps below to get started with setting up your account.">
      <div class="cur-onboarding__body">
        <MpProgressCard :done="done" :total="total" :title="`${done} of ${total} completed`" hide-count />

        <section v-for="group in ONBOARDING" :key="group.id" class="cur-onboarding__group">
          <h2 class="mp-meta-label text-medium-emphasis">{{ group.eyebrow }}</h2>
          <div class="cur-onboarding__sections">
            <MpChecklist
              v-for="section in group.sections"
              :key="section.id"
              :groups="CHECKLIST[section.id]!"
              :heading-level="3"
              :expanded="open[section.id] ?? null"
              @update:expanded="setOpen(section.id, $event)"
            >
              <template #actions="{ task }">
                <div class="d-flex flex-column align-start ga-3">
                  <button v-if="stepOf(task.id).guide" type="button" class="mp-link d-inline-flex align-center ga-1 text-body-2">
                    Setup guide<v-icon icon="external-link" size="x-small" />
                  </button>
                  <v-btn color="primary" variant="flat">{{ stepOf(task.id).action }}</v-btn>
                </div>
              </template>
            </MpChecklist>
          </div>
        </section>

        <p class="text-body-2 font-weight-bold text-center d-flex align-center justify-center ga-2">
          <v-icon icon="circle-help" size="small" />
          <span>Need help? Visit our <button type="button" class="mp-link">Help Center</button></span>
        </p>
      </div>
    </CurPage>
  </div>
</template>

<style scoped>
/* Live's page is one narrow column in the middle of the content. */
.cur-onboarding {
  max-width: var(--mp-layout-formMaxWidth);
  margin-inline: auto;
}

.cur-onboarding__body {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
}

.cur-onboarding__group {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
}

.cur-onboarding__sections {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
}
</style>
