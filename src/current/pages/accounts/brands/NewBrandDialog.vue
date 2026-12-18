<script setup lang="ts">
// New Brand, as live: a notice, Brand Name, Dkim Domain, Link Tracking Domain and the Mail Spreader
// IP addresses. Create closes it; nothing is saved.
import { computed, ref, watch } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormSection from '@/components/MpFormSection.vue'

const open = defineModel<boolean>({ required: true })

const DKIM: string[] = ['mail.example.com']
const LINK_DOMAINS: string[] = ['track.example.com']
const IPS: string[] = ['203.0.113.10', '203.0.113.11', '203.0.113.12']

const name = ref('')
const dkim = ref<string>('mail.example.com')
const linkDomain = ref<string | null>(null)
const picked = ref<string[]>([])
const all = computed({
  get: () => picked.value.length === IPS.length,
  set: (on: boolean) => {
    picked.value = on ? [...IPS] : []
  },
})

watch(open, (isOpen) => {
  if (!isOpen) {
    name.value = ''
    dkim.value = 'mail.example.com'
    linkDomain.value = null
    picked.value = []
  }
})
</script>

<template>
  <MpDialog v-model="open" title="New Brand" size="md">
    <MpAlert tone="info" live="off">
      You can create a brand in the user interface when reusing the existing DKIM domain, link tracking domain, and IP addresses.
      To create a brand with a new DKIM domain, link tracking domain, or IP addresses, please reach out to our Deliverability Team at
      <a class="mp-link" href="#" @click.prevent>deliverability@example.com</a>.
    </MpAlert>
    <v-text-field v-model="name" label="Brand Name *" />
    <v-select v-model="dkim" :items="DKIM" label="Dkim Domain" />
    <v-select v-model="linkDomain" :items="LINK_DOMAINS" label="Link Tracking Domain" />
    <MpFormSection title="Mail Spreader" />
    <v-table class="border rounded-lg">
      <thead>
        <tr>
          <th><v-checkbox v-model="all" label="All" hide-details /></th>
          <th>IP Address</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="ip in IPS" :key="ip">
          <td><v-checkbox v-model="picked" :value="ip" :aria-label="`Select ${ip}`" hide-details /></td>
          <td>{{ ip }}</td>
        </tr>
      </tbody>
    </v-table>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Create</v-btn>
    </template>
  </MpDialog>
</template>
