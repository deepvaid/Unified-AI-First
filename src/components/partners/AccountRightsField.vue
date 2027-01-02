<script setup lang="ts">
import { computed, useId } from 'vue'
import MpFormField from '@/components/MpFormField.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import type { AccountArea, AccountRights } from '@/partners/access'
import { ACCOUNT_AREAS, NEVER } from '@/partners/access'
import type { AccessLevel } from '@/partners/apps'

// What a partner can do in a merchant's account, part by part. The partner asks with it, the merchant answers with it,
// and both read it afterwards, so nobody has to compare two lists.

const rights = defineModel<AccountRights>({ required: true })
const props = defineProps<{
  label: string
  /** What the partner asked for: a part that has something else says so. */
  asked?: AccountRights
  /** Who reads what was asked for. */
  reader?: 'partner' | 'merchant'
  readonly?: boolean
  /** Its label is a heading, for a record with parts; in a form it reads as the label of a field. */
  heading?: boolean
  required?: boolean
  error?: string
}>()

const LEVELS: { value: AccessLevel; label: string }[] = [{ value: 'none', label: 'None' }, { value: 'view', label: 'View' }, { value: 'edit', label: 'Edit' }]
const SAID: Record<AccessLevel, string> = { none: 'Not open', view: 'View', edit: 'View and edit' }

/** To read, only what there is to say something about. */
const labelId = useId()
const areas = computed(() => ACCOUNT_AREAS.filter(({ id }) => !props.readonly || rights.value[id] !== 'none' || (props.asked && props.asked[id] !== 'none')))
const askedOtherwise = (id: AccountArea) => (props.asked && props.asked[id] !== rights.value[id] ? `${props.reader === 'partner' ? 'You' : 'They'} asked for: ${{ none: 'nothing', view: 'view', edit: 'edit' }[props.asked[id]]}` : '')
const set = (id: AccountArea, level: string | null) => { if (level) rights.value = { ...rights.value, [id]: level as AccessLevel } }
</script>

<template>
  <component :is="heading ? 'section' : MpFormField" v-bind="heading ? { 'aria-labelledby': labelId } : { label, required, error, hint: NEVER }">
    <h3 v-if="heading" :id="labelId" class="mp-section-title">{{ label }}</h3>
    <ul class="account-rights">
      <li v-for="area in areas" :key="area.id" class="account-rights__area">
        <div class="account-rights__body">
          <div class="account-rights__name">{{ area.label }}</div>
          <div class="account-rights__detail">{{ area.detail }}</div>
          <div v-if="askedOtherwise(area.id)" class="account-rights__asked">{{ askedOtherwise(area.id) }}</div>
        </div>
        <span v-if="readonly" class="account-rights__level" :class="{ 'account-rights__level--none': rights[area.id] === 'none' }">{{ SAID[rights[area.id]] }}</span>
        <MpSegmentedControl v-else size="sm" :ariaLabel="area.label" :items="LEVELS" :model-value="rights[area.id]" @update:model-value="set(area.id, $event)" />
      </li>
    </ul>
    <p v-if="heading && error" class="account-rights__error" role="alert">{{ error }}</p>
  </component>
</template>

<style scoped>
.account-rights {
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: var(--mp-fontSize-14);
}

.account-rights__area {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
  padding-block: var(--mp-space-10);
}

.account-rights__area + .account-rights__area {
  border-top: 1px solid var(--border-subtle);
}

.account-rights__body {
  flex: 1 1 180px;
  min-width: 0;
}

.account-rights__name {
  font-weight: var(--mp-fontWeight-medium);
  color: var(--text-primary);
}

.account-rights__detail,
.account-rights__asked {
  font-size: var(--mp-fontSize-12);
  color: var(--text-muted);
}

.account-rights__asked {
  color: var(--text-secondary);
  font-weight: var(--mp-fontWeight-medium);
}

.account-rights__error {
  margin: 0;
  font-size: var(--mp-fontSize-12);
  color: var(--neg-ink);
}

.account-rights__level--none {
  color: var(--text-muted);
}
</style>
