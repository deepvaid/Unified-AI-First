<script setup lang="ts">
// New Next Gen Segment — live /accounts/:accountId/segments/next-gen (docs/current-app/specs/segment-builder.md).
// The older layout: the My Segments breadcrumb, the name with the match switch, Include all active
// contacts, the rule cards with their criteria rows, Add Rule, the count and notes, Cancel and Save.
// The "Build Segments with AI" drawer is open when the page first renders, as live. Add Criteria and
// Add Rule add rows, the trash removes one (a rule goes with its last criteria, as live). Cancel and
// Save return to Segments; nothing is stored or run.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'
import AiSegmentDrawer from './AiSegmentDrawer.vue'
import { CATEGORIES, INCLUDE_ALL_TOOLTIP, MAX_CRITERIA } from './data'

interface Criteria {
  id: number
  category: string | null
}
interface Rule {
  id: number
  criteria: Criteria[]
}

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const segmentsPath = cur(`/accounts/${accountId}/segments`)
const crumbs = [{ title: 'My Segments', to: segmentsPath }, { title: 'New Next Gen Segment' }]

const name = ref('')
// Live's label reads "AND (Match all)" whether the switch is on or off (docs/rebuild/new-segment/AUDIT.md).
const matchAll = ref(true)
const includeAll = ref(false)

let nextId = 1
const newCriteria = (): Criteria => ({ id: nextId++, category: null })
const newRule = (): Rule => ({ id: nextId++, criteria: [newCriteria()] })
const rules = ref<Rule[]>([newRule()])

const total = computed(() => rules.value.reduce((count, rule) => count + rule.criteria.length, 0))
// Live's Save waits for a name and every criteria complete; here a criteria is its category.
const canSave = computed(
  () => !!name.value.trim() && total.value > 0 && rules.value.every((rule) => rule.criteria.every((item) => !!item.category)),
)

function addCriteria(rule: Rule) {
  rule.criteria.push(newCriteria())
}
function removeCriteria(rule: Rule, id: number) {
  rule.criteria = rule.criteria.filter((item) => item.id !== id)
  if (!rule.criteria.length) rules.value = rules.value.filter((other) => other.id !== rule.id)
}
function addRule() {
  rules.value.push(newRule())
}

const aiOpen = ref(true)

function save() {
  router.push(segmentsPath)
}
</script>

<template>
  <CurPage title="New Next Gen Segment" :breadcrumb="crumbs">
    <div class="cur-segment">
      <div class="d-flex align-end ga-6">
        <v-text-field v-model="name" label="Segment Name *" class="flex-grow-1" />
        <v-switch v-model="matchAll" label="AND (Match all)" hide-details class="flex-grow-0" />
      </div>

      <div class="d-flex align-center ga-1">
        <v-switch v-model="includeAll" label="Include all active contacts" hide-details class="flex-grow-0" />
        <v-tooltip location="top" max-width="360">
          <template #activator="{ props: tip }">
            <v-btn v-bind="tip" icon="info" variant="text" size="small" aria-label="About Include all active contacts" />
          </template>
          {{ INCLUDE_ALL_TOOLTIP }}
        </v-tooltip>
      </div>

      <v-card v-for="(rule, ruleIndex) in rules" :key="rule.id" flat border rounded="lg" class="mp-card-inset cur-segment__rule">
        <div class="d-flex align-center ga-2">
          <v-icon icon="grip-vertical" aria-hidden="true" />
          <h2 class="text-subtitle-1 font-weight-bold">Rule {{ ruleIndex + 1 }}</h2>
        </div>

        <v-card v-for="item in rule.criteria" :key="item.id" flat border rounded="lg" class="mp-card-inset cur-segment__criteria">
          <v-icon icon="grip-vertical" aria-hidden="true" class="cur-segment__grip" />
          <v-select v-model="item.category" :items="CATEGORIES" label="Select the category *" class="cur-segment__category" />
          <v-spacer />
          <v-btn icon="trash-2" variant="outlined" size="small" aria-label="Delete criteria" @click="removeCriteria(rule, item.id)" />
        </v-card>

        <div class="d-flex align-center ga-3">
          <v-btn variant="text" prepend-icon="plus" :disabled="total >= MAX_CRITERIA" @click="addCriteria(rule)">Add Criteria</v-btn>
          <v-btn variant="tonal" color="success" prepend-icon="network" @click="aiOpen = true">Build with AI</v-btn>
        </div>
      </v-card>

      <div>
        <v-btn variant="text" prepend-icon="plus" :disabled="total >= MAX_CRITERIA" @click="addRule">Add Rule</v-btn>
      </div>

      <div class="text-body-2">
        <p class="font-weight-bold">Total criteria count: {{ total }}/{{ MAX_CRITERIA }}</p>
        <p>
          You can select nested segments with a maximum total of 100 filters. Having a high filter count affects the
          performance of the segment negatively.
        </p>
        <p>Note: Segments are calculated using Eastern Time (ET)</p>
      </div>

      <div class="d-flex ga-2">
        <v-btn variant="outlined" :to="segmentsPath">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!canSave" @click="save">Save</v-btn>
      </div>
    </div>

    <AiSegmentDrawer v-model="aiOpen" />
  </CurPage>
</template>

<style scoped>
.cur-segment {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.cur-segment__rule {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.cur-segment__criteria {
  display: flex;
  align-items: flex-end;
  gap: var(--mp-space-8);
}

/* The grip sits on the field's centre line, below the field's top label. */
.cur-segment__grip {
  margin-bottom: var(--mp-space-8);
}

.cur-segment__category {
  flex: 0 1 var(--mp-component-dialog-width-sm);
}
</style>
