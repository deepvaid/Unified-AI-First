<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { listProblem, readOrderList } from '@/b2b/orderList'
import MpDialog from '@/components/MpDialog.vue'
import { useBuyerLines } from './buyerLines'
import type { BuyerRow } from './buyerLines'

// Quick order's "Paste a list": a part number and how many on each line, pasted or from a file. Every line says what it
// was read as while somebody types. One that is not clear asks, with its answers to press, and holds nothing else up.

const open = defineModel<boolean>({ required: true })
const emit = defineEmits<{ use: [quantities: { row: BuyerRow; qty: number }[]] }>()
const { rows, nameOf, problemOf } = useBuyerLines()

const text = ref('')
/** What was chosen for a line, by its own words: editing another line keeps it. */
const chosen = ref<Record<string, string>>({})
const counts = ref<Record<string, number>>({})
watch(open, (now) => { if (now) { text.value = ''; chosen.value = {}; counts.value = {}; fileProblem.value = '' } })

const lines = computed(() => readOrderList(text.value, rows.value).map((line) => {
  const row = line.row ?? rows.value.find(({ key }) => key === chosen.value[line.text])
  const qty = counts.value[line.text] ?? line.qty
  const problem = listProblem({ ...line, row, qty }) || problemOf(row!, qty!)
  return { ...line, row, qty, problem }
}))
const ready = computed(() => lines.value.filter(({ problem }) => !problem))
const asks = computed(() => lines.value.filter(({ problem }) => problem))

const picker = ref<HTMLInputElement | null>(null)
const fileProblem = ref('')
async function read(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  fileProblem.value = /\.(csv|txt)$/i.test(file.name) && file.size < 1_000_000 ? '' : 'Choose a CSV or text file under 1 MB.'
  if (!fileProblem.value) text.value = (await file.text()).replace(/"/g, '')
}
function use() {
  const together = new Map<string, { row: BuyerRow; qty: number }>()
  for (const { row, qty } of ready.value) together.set(row!.key, { row: row!, qty: (together.get(row!.key)?.qty ?? 0) + qty! })
  emit('use', [...together.values()])
  open.value = false
}
</script>

<template>
  <MpDialog v-model="open" title="Paste a list" subtitle="A part number and how many, one product to a line.">
    <div class="sf-paste">
      <div class="sf-field">
        <label for="sf-paste-text">Your list</label>
        <textarea id="sf-paste-text" v-model="text" class="sf-input sf-paste__text" rows="6" spellcheck="false" placeholder="TQ-BRK-4471 10&#10;24 x TQ-FLT-2105&#10;DOT 4 brake fluid, 12" />
      </div>
      <div>
        <input ref="picker" type="file" accept=".csv,.txt,text/csv,text/plain" class="d-none" aria-label="File with your list" @change="read">
        <button type="button" class="sfb__link" @click="picker?.click()">Or choose a file</button>
        <p v-if="fileProblem" class="sf-field__error" role="alert">{{ fileProblem }}</p>
      </div>

      <template v-if="lines.length">
        <p class="sf-paste__says" role="status"><strong>{{ ready.length }} {{ ready.length === 1 ? 'line is' : 'lines are' }} ready</strong>{{ asks.length ? `, ${asks.length} ${asks.length === 1 ? 'needs' : 'need'} a look` : '' }}</p>
        <ul class="sf-paste__lines">
          <li v-for="line in [...asks, ...ready]" :key="`${line.at} ${line.text}`" :class="{ 'is-open': line.problem }">
            <span class="sf-paste__read">{{ line.row ? `${line.qty ?? '?'} × ${nameOf(line.row)}` : line.text }}</span>
            <span v-if="line.row" class="sf-muted">{{ line.row.sku }}</span>
            <span v-if="line.problem" class="sf-paste__why">{{ line.problem }}</span>
            <span v-if="!line.row && line.options.length" class="sf-paste__options">
              <button v-for="option in line.options" :key="option.key" type="button" @click="chosen[line.text] = option.key">{{ nameOf(option) }}<small>{{ option.sku }}</small></button>
            </span>
            <label v-else-if="line.row && line.problem" class="sf-paste__qty">Quantity of {{ nameOf(line.row) }}
              <input class="sf-input" type="number" min="1" inputmode="numeric" :value="line.qty" @change="counts[line.text] = Number(($event.target as HTMLInputElement).value)">
            </label>
          </li>
        </ul>
      </template>
    </div>
    <template #footer>
      <button type="button" class="sf-button sf-button--secondary" @click="open = false">Cancel</button>
      <button type="button" class="sf-button" :disabled="!ready.length" @click="use">{{ ready.length ? `Put ${ready.length} ${ready.length === 1 ? 'line' : 'lines'} in the order` : 'Put them in the order' }}</button>
    </template>
  </MpDialog>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped src="./storefront-business.css"></style>
<style scoped>
.sf-paste {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sf-paste__text {
  height: auto;
  padding-block: 10px;
  font-family: ui-monospace, Menlo, monospace;
  font-size: 14px;
  line-height: 1.6;
  resize: vertical;
}

.sf-paste__says {
  margin: 4px 0 0;
}

.sf-paste__lines {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sf-paste__lines li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  padding: 10px 0;
  border-top: 1px solid var(--sf-divider, #e3e3e0);
  font-size: 14px;
}

.sf-paste__read {
  flex: 1 1 240px;
  overflow-wrap: anywhere;
}

.is-open .sf-paste__read {
  font-weight: 600;
}

.sf-paste__why {
  flex-basis: 100%;
  color: #a3262a;
}

.sf-paste__options {
  display: flex;
  flex-basis: 100%;
  flex-wrap: wrap;
  gap: 8px;
}

.sf-paste__options button {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 8px 12px;
  border: 1px solid var(--sf-divider, #cfcfca);
  border-radius: 8px;
  text-align: start;
}

.sf-paste__options button:hover {
  border-color: currentcolor;
}

.sf-paste__options button:focus-visible {
  outline: 2px solid var(--sf-focus, #2563eb);
  outline-offset: 2px;
}

.sf-paste__options small {
  color: var(--sf-muted, #5f5f5f);
}

.sf-paste__qty {
  display: flex;
  flex-basis: 100%;
  align-items: center;
  gap: 12px;
}

.sf-paste__qty input {
  width: 96px;
}
</style>
