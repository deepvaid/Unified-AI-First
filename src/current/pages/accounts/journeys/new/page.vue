<script setup lang="ts">
// Journey Selection — live /accounts/:accountId/journeys/new (docs/current-app/specs/journeys.md, "NEW JOURNEY",
// and journey-selection.md). The older layout: a two-level breadcrumb, the title, "Select your Journey
// Experience" with Build with AI, seven option cards in a grid and Cancel. "Create from scratch" and Build
// with AI open the Journey Settings form; a template card opens its dialog, whose Create opens the wizard.
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'
import TemplateDialog from './TemplateDialog.vue'
import { BUILD_WITH_AI, FROM_SCRATCH, JOURNEY_OPTIONS, type JourneyOption } from './data'
import { pickJourney } from './picked'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/journeys`)
const scratchPath = `${listPath}/new/scratch`

const dialogOpen = ref(false)
const picked = ref<JourneyOption | null>(null)

function choose(option: JourneyOption) {
  if (option.slug === 'scratch') {
    pickJourney(accountId, FROM_SCRATCH)
    void router.push(scratchPath)
    return
  }
  picked.value = option
  dialogOpen.value = true
}

function buildWithAi() {
  pickJourney(accountId, BUILD_WITH_AI)
  void router.push(`${scratchPath}?buildWithAI=true`)
}

function create() {
  pickJourney(accountId, picked.value!.title)
  void router.push(`${listPath}/new/template`)
}
</script>

<template>
  <CurPage
    title="Journey Selection"
    :breadcrumb="[{ title: 'My Journeys', to: listPath }, { title: 'Journey Selection' }]"
  >
    <div class="d-flex flex-wrap align-center ga-4">
      <span>Select your Journey Experience</span>
      <v-btn color="success" variant="flat" prepend-icon="network" @click="buildWithAi">Build with AI</v-btn>
    </div>

    <div class="cur-journey-options">
      <MpOptionCard
        v-for="option in JOURNEY_OPTIONS"
        :key="option.slug"
        :title="option.title"
        :description="option.description"
        :icon="option.icon"
        :heading-level="2"
        :data-template="option.slug"
        @click="choose(option)"
      >
        <template v-if="option.isNew" #title-append>
          <MpStatusChip status="New" type="general" size="sm" />
        </template>
      </MpOptionCard>
    </div>

    <div>
      <v-btn variant="outlined" :to="listPath">Cancel</v-btn>
    </div>

    <TemplateDialog v-if="picked" v-model="dialogOpen" :template="picked" @create="create" />
  </CurPage>
</template>

<style scoped>
.cur-journey-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--mp-component-toolbar-searchMinWidth)), 1fr));
  gap: var(--mp-space-16);
}
</style>
