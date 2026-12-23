<script setup lang="ts">
// "Two-step sign-in is required": over the first page of the app a paid account opens, until it is set
// up. A trial does without it, and the accounts that came with the prototype are left alone
// (`needsTwoStep` in usePlg). It comes back after a refresh, and leaves the page under it as it was.
import { computed, nextTick, ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormField from '@/components/MpFormField.vue'
import { useToast } from '@/composables/useToast'
import { makeRecoveryCodes, recoveryCodesText, SETUP_KEY } from '@/plg/twoStep'
import { useAccountsStore } from '@/stores/useAccounts'
import { usePlgStore } from '@/stores/usePlg'

const plg = usePlgStore()
const accounts = useAccountsStore()
const toast = useToast()

type Step = 'why' | 'app' | 'codes'
const step = ref<Step>('why')
const code = ref('')
const checking = ref(false)
const saved = ref(false)
const codes = ref<string[]>([])

const title = computed(() => ({
  why: 'Two-step sign-in is required',
  app: 'Connect your authenticator app',
  codes: 'Save your recovery codes',
})[step.value])

// Set back as it opens, not as it closes: the last step stays on it while it fades.
watch(() => plg.needsTwoStep, (needed) => {
  if (!needed) return
  step.value = 'why'
  code.value = ''
  saved.value = false
})

// Each step takes the place of the last one's button: the keyboard goes on from the new step.
const body = ref<HTMLElement | null>(null)
async function goTo(next: Step) {
  step.value = next
  await nextTick()
  body.value?.focus()
}

async function confirm() {
  if (code.value.length !== 6 || checking.value) return
  checking.value = true
  await new Promise((done) => setTimeout(done, 700))
  checking.value = false
  codes.value = makeRecoveryCodes()
  void goTo('codes')
}

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(`${what} copied`)
  } catch {
    toast.error('Couldn’t copy. Select the text instead.')
  }
}

function download() {
  const url = URL.createObjectURL(new Blob([recoveryCodesText(accounts.activeAccount.name, codes.value)], { type: 'text/plain;charset=utf-8;' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'maropost-recovery-codes.txt'
  link.click()
  URL.revokeObjectURL(url)
}

function finish() {
  plg.turnOnTwoStep()
  toast.success('Two-step sign-in is on')
}
</script>

<template>
  <MpDialog :model-value="plg.needsTwoStep" :title="title" icon="shield-check" size="sm" :dismissible="false">
    <div ref="body" tabindex="-1" role="group" :aria-label="title" class="two-step">
      <template v-if="step === 'why'">
        <p>{{ accounts.activeAccount.name }} is on a paid plan, so signing in now takes a code from your phone as well as your password.</p>
        <p class="two-step__quiet">It takes about two minutes, and you come straight back to this page.</p>
      </template>

      <template v-else-if="step === 'app'">
        <div class="two-step__qr" role="img" aria-label="QR code, a placeholder in this prototype">
          <v-icon size="64">qr-code</v-icon>
        </div>
        <p>Scan this with your authenticator app, or type the key into it.</p>
        <div class="two-step__key">
          <code>{{ SETUP_KEY }}</code>
          <v-btn icon="copy" variant="text" size="small" aria-label="Copy setup key" @click="copy(SETUP_KEY, 'Setup key')" />
        </div>
        <MpFormField label="The 6-digit code from your app" hint="In this prototype any six digits work.">
          <v-otp-input v-model="code" length="6" type="number" :disabled="checking" @finish="confirm" />
        </MpFormField>
      </template>

      <template v-else>
        <p>If you lose your phone, one of these signs you in. Each works once.</p>
        <ul class="two-step__codes" aria-label="Recovery codes">
          <li v-for="item in codes" :key="item"><code>{{ item }}</code></li>
        </ul>
        <div class="d-flex flex-wrap ga-2">
          <v-btn variant="outlined" size="small" class="text-none" prepend-icon="copy" @click="copy(codes.join('\n'), 'Recovery codes')">Copy</v-btn>
          <v-btn variant="outlined" size="small" class="text-none" prepend-icon="download" @click="download">Download</v-btn>
        </div>
        <v-checkbox v-model="saved" label="I’ve saved these codes somewhere safe" />
      </template>
    </div>

    <template #footer>
      <v-btn v-if="step === 'why'" color="primary" variant="flat" class="text-none" @click="goTo('app')">Set up now</v-btn>
      <v-btn v-else-if="step === 'app'" color="primary" variant="flat" class="text-none" :disabled="code.length !== 6" :loading="checking" @click="confirm">Confirm code</v-btn>
      <v-btn v-else color="primary" variant="flat" class="text-none" :disabled="!saved" @click="finish">Done</v-btn>
    </template>
  </MpDialog>
</template>

<style scoped>
.two-step {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-dialog-gap);
  outline: none;
}

.two-step p {
  margin: 0;
  line-height: 1.5;
}

.two-step__quiet {
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

.two-step__qr {
  display: grid;
  place-items: center;
  align-self: center;
  padding: var(--mp-space-24);
  border: 1px dashed var(--border-default);
  border-radius: var(--mp-radius-12);
  background: var(--surface-secondary);
  color: var(--on-surface-muted);
}

.two-step__key {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8);
}

.two-step code {
  font-family: var(--mp-fontFamily-mono);
  font-size: var(--mp-fontSize-14);
  letter-spacing: var(--mp-letterSpacing-wide);
}

.two-step__codes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-8) var(--mp-space-24);
  margin: 0;
  padding: var(--mp-space-16);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
  background: var(--surface-secondary);
  color: var(--on-surface);
  list-style: none;
}
</style>
