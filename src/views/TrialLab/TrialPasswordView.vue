<script setup lang="ts">
// Set password: where the email's link lands in the live flow. The password stays in this component and
// is cleared on submit; only that one was set is kept. Then the workspace is made and the app opens.
import { computed, onMounted, ref } from 'vue'
import MpWizardSteps from '@/components/MpWizardSteps.vue'
import { PASSWORD_MIN_LENGTH, validatePassword } from '@/stores/trialLabData'
import { useTrialRun } from './useTrialRun'
import { stepIndexFor, stepLabelsFor } from './trialLabSteps'

const { store, variant, run, config, family, arrive, advanceFrom } = useTrialRun()

const password = ref('')
const show = ref(false)
const tried = ref(false)
const problem = computed(() => (tried.value ? validatePassword(password.value) : ''))

onMounted(() => arrive('password'))

// Set before: in the tab the email's link opened, while this one waited, or ahead of a refresh or Back.
const alreadySet = computed(() => !mine.value && !!run.value?.account.passwordSetAt)
const mine = ref(false)

function submit() {
  tried.value = true
  if (validatePassword(password.value)) return
  mine.value = true
  store.setPassword(variant.value)
  tried.value = false
  password.value = ''
  void advanceFrom('password', true)
}
</script>

<template>
  <div class="tl-stage">
    <MpWizardSteps :steps="stepLabelsFor(config, family)" :current="stepIndexFor(config, 'password', family)" class="tl-stage__steps" />

    <v-card v-if="run && alreadySet" flat border rounded="lg" class="tl-stage__card">
      <h1 class="tl-stage__title">Your password is set</h1>
      <p class="tl-stage__lede">You have a password for {{ run.account.email }}. Go on to your account.</p>
      <v-btn color="primary" variant="flat" size="large" block class="text-none mt-6" @click="advanceFrom('password', true)">Open my account</v-btn>
    </v-card>
    <v-card v-else-if="run" flat border rounded="lg" class="tl-stage__card">
      <h1 class="tl-stage__title">Set your password</h1>
      <p class="tl-stage__lede">Your email is verified. Choose a password for {{ run.account.email }}, and your account opens.</p>
      <form novalidate @submit.prevent="submit">
        <!-- For password managers: which account the password is for. -->
        <input type="email" :value="run.account.email" autocomplete="username" class="d-none" readonly>
        <v-text-field
          v-model="password"
          label="Password *"
          :type="show ? 'text' : 'password'"
          autocomplete="new-password"
          :hint="problem ? undefined : `At least ${PASSWORD_MIN_LENGTH} characters.`"
          persistent-hint
          :error-messages="problem ? [problem] : []"
          :append-inner-icon="show ? 'eye-off' : 'eye'"
          autofocus
          @click:append-inner="show = !show"
        />
        <v-btn type="submit" color="primary" variant="flat" size="large" block class="text-none mt-6">Open my account</v-btn>
      </form>
    </v-card>
  </div>
</template>

<style scoped src="./trialStage.css"></style>
