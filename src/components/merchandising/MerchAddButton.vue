<script setup lang="ts">
// A page's "New …" button: off, with the reason, once a trial store has all it may have.
import { computed } from 'vue'
import { useMerchPackage } from '@/composables/useMerchPackage'
import { limitSentence, type MerchLimit } from '@/plg/merchandising'

const props = defineProps<{ limit: MerchLimit; label: string }>()
const emit = defineEmits<{ click: [] }>()

const { limitFor } = useMerchPackage()
const reached = computed(() => limitFor(props.limit).reached)
</script>

<template>
  <!-- The span takes the hover a disabled button cannot; the page's MerchLimitNote says the same in words. -->
  <v-tooltip v-if="reached" :text="limitSentence(limit)" location="bottom">
    <template #activator="{ props: tooltip }">
      <span v-bind="tooltip">
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="plus" disabled>{{ label }}</v-btn>
      </span>
    </template>
  </v-tooltip>
  <v-btn v-else color="primary" variant="flat" class="text-none" prepend-icon="plus" @click="emit('click')">{{ label }}</v-btn>
</template>
