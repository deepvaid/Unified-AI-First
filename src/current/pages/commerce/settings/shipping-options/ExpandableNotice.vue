<script setup lang="ts">
// Live's collapsible info row: the line and its "Learn more" link, a chevron at the end that opens
// the list under it. Where the list was not captured (Custom Shipping's weight row) the chevron keeps
// its look and opens nothing.
import { ref } from 'vue'
import MpAlert from '@/components/MpAlert.vue'

const props = defineProps<{ text: string; items?: string[] }>()
const open = ref(false)
const toggle = () => {
  if (props.items?.length) open.value = !open.value
}
</script>

<template>
  <MpAlert tone="info" live="off">
    <div class="d-flex align-center ga-2">
      <span class="flex-grow-1">{{ text }} <a class="mp-link" href="#" @click.prevent>Learn more</a></span>
      <v-btn
        :icon="open ? 'chevron-up' : 'chevron-down'"
        variant="text"
        size="small"
        :aria-label="open ? 'Show less' : 'Show more'"
        :aria-expanded="open"
        @click="toggle"
      />
    </div>
    <ul v-if="open && items?.length" class="ps-5">
      <li v-for="item in items" :key="item">{{ item }}</li>
    </ul>
  </MpAlert>
</template>
