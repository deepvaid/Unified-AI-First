<script setup lang="ts">
// "Check your email", with the email itself under it: the prototype sends none, so the page shows what
// would arrive and its button does what the email's would.
import { nextTick, ref } from 'vue'
import { validateWorkEmail } from '@/stores/trialLabData'

const props = defineProps<{
  email: string
  /** Where the email's button leads; null when there is no live link. */
  link: string | null
  expired?: boolean
}>()
const emit = defineEmits<{ resend: []; changeEmail: [email: string] }>()

const editing = ref(false)
const next = ref('')
const problem = ref('')
function edit() {
  next.value = props.email
  problem.value = ''
  editing.value = true
}
function save() {
  problem.value = validateWorkEmail(next.value)
  if (problem.value) return
  editing.value = false
  if (next.value.trim() !== props.email) emit('changeEmail', next.value.trim())
  else emit('resend')
  // The form is gone with the focus in it.
  void nextTick(() => changeButton.value?.$el.focus())
}
const changeButton = ref<{ $el: HTMLElement } | null>(null)
</script>

<template>
  <div class="trial-email">
    <p class="trial-email__lede">We sent a link to <strong>{{ email }}</strong>. Open it to verify your email and set your password.</p>

    <section class="trial-email__mail" aria-label="The email">
      <div class="trial-email__head">
        <v-icon size="18">mail</v-icon>
        <span class="trial-email__subject">Welcome to Maropost! Verify your email</span>
      </div>
      <div class="trial-email__body">
        <p>Your 14-day free trial is ready. Verify your email to set a password and open your account.</p>
        <v-btn v-if="link && !expired" color="primary" variant="flat" class="text-none" :to="link">Verify email</v-btn>
        <p v-else class="trial-email__stale">This link has expired. Send a new email.</p>
      </div>
    </section>
    <p class="trial-email__note">This prototype sends no email. Above is the one that would arrive.</p>

    <form v-if="editing" class="trial-email__edit" novalidate @submit.prevent="save">
      <v-text-field v-model="next" label="Work email" type="email" autocomplete="email" autofocus :error-messages="problem ? [problem] : []" />
      <v-btn type="submit" variant="flat" color="primary" class="text-none">Save and resend</v-btn>
    </form>
    <div v-else class="trial-email__row">
      <v-btn variant="text" class="text-none" prepend-icon="refresh-cw" @click="emit('resend')">Resend email</v-btn>
      <v-btn ref="changeButton" variant="text" class="text-none" @click="edit">Change email</v-btn>
    </div>
  </div>
</template>

<style scoped>
.trial-email {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.trial-email__lede,
.trial-email__note {
  margin: 0;
  color: var(--text-secondary);
  line-height: 1.5;
}

.trial-email__note {
  font-size: var(--mp-fontSize-12);
  color: var(--text-muted);
}

.trial-email__mail {
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
}

.trial-email__head {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  padding: var(--mp-space-12) var(--mp-space-16);
  border-bottom: 1px solid var(--border-subtle);
  background: var(--surface-secondary);
  color: var(--on-surface);
}

.trial-email__subject {
  font-weight: var(--mp-fontWeight-semibold);
}

.trial-email__body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--mp-space-16);
  padding: var(--mp-space-20) var(--mp-space-16);
}

.trial-email__body p {
  margin: 0;
  line-height: 1.5;
}

.trial-email__stale {
  color: var(--text-secondary);
}

.trial-email__row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--mp-space-8);
}

.trial-email__edit {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--mp-component-field-groupGap);
}

.trial-email__edit :deep(.v-input) {
  width: 100%;
}
</style>
