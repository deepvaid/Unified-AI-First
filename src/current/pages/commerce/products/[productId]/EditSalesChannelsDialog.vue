<script setup lang="ts">
// "Edit Sales Channels", as live (docs/current-app/specs/product-editor.md): a note, then a table of
// channels with a checkbox in the Sales channel column (and its header), a theme and a template per
// channel. Escape does not close it (live); Cancel and ✕ do; Save closes. It opens with every channel
// ticked, as on a saved product; `unticked` opens it empty, as on a new gift card product.
import { computed, ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { SALES_CHANNELS, TEMPLATES, THEMES } from './data'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{ unticked?: boolean }>()

const included = ref<number[]>([])
const themes = ref<Record<number, string | null>>({})
const templates = ref<Record<number, string | null>>({})
const allIncluded = computed(() => included.value.length === SALES_CHANNELS.length)

watch(open, (isOpen) => {
  if (!isOpen) return
  included.value = props.unticked ? [] : SALES_CHANNELS.map((channel) => channel.id)
  themes.value = {}
  templates.value = {}
}, { immediate: true })

function toggleAll(on: boolean | null) {
  included.value = on ? SALES_CHANNELS.map((channel) => channel.id) : []
}

const headers = [
  { title: 'Sales channel', key: 'name', sortable: false },
  { title: 'Theme', key: 'theme', sortable: false },
  { title: 'Template', key: 'template', sortable: false },
]
</script>

<template>
  <MpDialog v-model="open" title="Edit Sales Channels" size="lg" persistent>
    <p class="text-body-2 mb-0">
      Check a channel to include it. When checked, you can set a theme and storefront template for that channel.
    </p>
    <CurTable :headers="headers" :items="SALES_CHANNELS" hide-default-footer>
      <template #header.name>
        <div class="d-flex align-center ga-2">
          <v-checkbox-btn class="flex-grow-0" :model-value="allIncluded" aria-label="Include every sales channel" @update:model-value="toggleAll" />
          Sales channel
        </div>
      </template>
      <template #item.name="{ item }">
        <div class="d-flex align-center ga-2">
          <v-checkbox-btn v-model="included" class="flex-grow-0" :value="item.id" :aria-label="`Include ${item.name}`" />
          {{ item.name }}
        </div>
      </template>
      <template #item.theme="{ item }">
        <!-- A cell editor: no label of its own, no message line. -->
        <v-select
          v-model="themes[item.id]"
          :items="THEMES"
          placeholder="Select theme"
          :aria-label="`Theme for ${item.name}`"
          :disabled="!included.includes(item.id)"
          hide-details
        />
      </template>
      <template #item.template="{ item }">
        <v-select
          v-model="templates[item.id]"
          :items="TEMPLATES"
          :aria-label="`Template for ${item.name}`"
          :disabled="!included.includes(item.id)"
          hide-details
        />
      </template>
    </CurTable>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Save</v-btn>
    </template>
  </MpDialog>
</template>
