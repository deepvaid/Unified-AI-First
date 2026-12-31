<script setup lang="ts">
// The company you are in, and the others you can switch to: the app's account button and its list, at the start of the
// bar. In the prototype the others are the sample partners, and whoever Maropost approved since.
import { computed, ref } from 'vue'
import SwitchList from '@/components/account/SwitchList.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { typesText } from '@/partners/model'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { useGoHome } from './goHome'

const portal = usePartnerPortal()
const goHome = useGoHome()
const open = ref(false)
const items = computed(() => portal.companies.map(({ id, name, look, ...company }) => ({ id, name, look, sub: `${typesText({ id, name, look, ...company })}${portal.todayOnly ? '' : ` · Tier: ${company.tier}`}` })))

async function switchTo(id: string) {
  open.value = false
  if (id !== portal.company.id && await goHome()) portal.openCompany(id)
}
</script>

<template>
  <v-menu v-model="open" location="bottom start" offset="8" :close-on-content-click="false">
    <template #activator="{ props }">
      <button v-bind="props" type="button" class="account-pill company" aria-haspopup="dialog" :aria-label="`Switch partner. You are in ${portal.company.name}`">
        <PartnerMark :look="portal.company.look" size="sm" />
        <span class="account-pill__name company__name">{{ portal.company.name }}</span>
        <v-icon size="14" class="account-pill__icon company__arrow">chevron-down</v-icon>
      </button>
    </template>
    <div class="account-panel" role="dialog" aria-label="Switch partner">
      <SwitchList :items="items" :active-id="portal.company.id" placeholder="Search by name" ariaLabel="Search partners by name" many="partners" @choose="switchTo">
        <template #mark="{ item }"><PartnerMark :look="item.look" size="sm" /></template>
        <template #footer>
          <RouterLink class="um-item" :to="{ name: 'PartnerApply' }" @click="open = false">
            <v-icon class="um-item__icon" size="20">plus</v-icon>
            <span class="um-item__body">
              <span class="um-item__title d-block">Become a partner</span>
              <span class="um-item__sub d-block">Apply with another company</span>
            </span>
          </RouterLink>
        </template>
      </SwitchList>
    </div>
  </v-menu>
</template>

<style scoped lang="scss">
@use '../../styles/account-pill';
@use '../../styles/user-menu-rows';

/* The company's own mark in the button, a little smaller than in the list. */
.company {
  padding-inline-start: var(--mp-space-8);
}

.company :deep(.partner-mark) {
  width: var(--mp-space-24);
  height: var(--mp-space-24);
  font-size: var(--mp-fontSize-10);
}

/* A phone has room for the mark; the name is in the list. */
@media (max-width: 600px) {
  .company__name {
    display: none;
  }
}

@media (max-width: 340px) {
  .company :deep(.company__arrow) {
    display: none;
  }
}
</style>
