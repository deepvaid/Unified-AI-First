<script setup lang="ts">
// Settings — live /accounts/:accountId/settings (docs/current-app/specs/settings.md), in the target
// app's Settings (shell/SettingsShell.vue): the rail lists live's eight sections and carries its
// search, so live's tabs and search field are not drawn twice; the page keeps the sections of link
// cards, in live order.
import { useRoute } from 'vue-router'
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../kit/CurPage.vue'
import { cur } from '../../../paths'
import { SECTIONS, type SettingsCard } from './data'

const accountId = String(useRoute().params.accountId)
const target = (card: SettingsCard) => cur(`/${card.scope}/${accountId}${card.path}`)
</script>

<template>
  <CurPage title="Settings">
    <div class="cur-settings">
      <section v-for="section in SECTIONS" :key="section.key">
        <MpSectionHeader :title="section.title" :icon="section.icon" />
        <v-row>
          <v-col v-for="card in section.cards" :key="card.label" cols="12" sm="6" lg="4">
            <MpOptionCard :title="card.label" :icon="card.icon" :to="target(card)" class="h-100" />
          </v-col>
        </v-row>
      </section>
    </div>
  </CurPage>
</template>

<style scoped>
.cur-settings {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-32);
}
</style>
