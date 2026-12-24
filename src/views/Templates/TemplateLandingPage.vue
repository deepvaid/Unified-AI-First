<script setup lang="ts">
import ModuleLandingPage, { type ChildPage } from '@/components/ModuleLandingPage.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'

// MODULE LANDING TEMPLATE — the front door of a module: its own work first, then its pages.
// Copied from src/views/Marketing/MarketingLanding.vue.

const pages: ChildPage[] = [
  { icon: 'table', title: 'Child page A', fact: '24 records, 3 drafts', to: '/templates/list' },
  { icon: 'file-text', title: 'Child page B', fact: '12 records', to: '/templates/detail' },
  { icon: 'panel-right', title: 'Child page C', fact: '8 live of 10', to: '/templates/form-drawer' },
  { icon: 'list-checks', title: 'Child page D', fact: '3 waiting', to: '/templates/wizard' },
]
</script>

<template>
  <ModuleLandingPage title="Module name" description="What happened, and what is due next." pages-title="Everything in this module" :child-pages="pages">
    <template #actions>
      <v-btn variant="outlined" to="/templates/form-drawer">Secondary action</v-btn>
      <v-btn color="primary" variant="flat" prepend-icon="plus" to="/templates/wizard">Primary action</v-btn>
    </template>
    <div class="mp-landing-row">
      <MpWidgetCard title="What happened">
        <MpListRow v-for="n in 4" :key="n" variant="divided" to="/templates/detail" :title="`Result ${n}`" subtitle="When, and to whom" meta="Value" />
      </MpWidgetCard>
      <MpWidgetCard title="What is due next">
        <MpListRow v-for="n in 3" :key="n" variant="divided" to="/templates/detail" :title="`Due item ${n}`" subtitle="Supporting line" />
      </MpWidgetCard>
    </div>
  </ModuleLandingPage>
</template>
