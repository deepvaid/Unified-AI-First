<script setup lang="ts">
// The free trial's first page, as production has it: what the trial is on one side, three fields on the
// other. Nothing is sent anywhere; the page owns what happens next.
import { computed, ref } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { validateWorkEmail } from '@/stores/trialLabData'

const { signIn = '/main-landing/login.html' } = defineProps<{
  /** An account already exists for the email. */
  existing?: boolean
  submitting?: boolean
  /** Where "Sign in" leads. */
  signIn?: string
}>()
const emit = defineEmits<{ submit: [form: { email: string; country: string; company: string }]; resume: [] }>()

const BENEFITS = [
  'Marketing, Commerce, Merchandising and Service Cloud',
  '14-day free trial with guided support',
  'See what’s possible before committing',
]
const COUNTRIES = ['Australia', 'Canada', 'France', 'Germany', 'India', 'Ireland', 'Netherlands', 'New Zealand', 'Singapore', 'Sweden', 'United Kingdom', 'United States']

const email = ref('')
const country = ref<string | null>(null)
const company = ref('')
const tried = ref(false)
const problems = computed(() => ({
  email: validateWorkEmail(email.value),
  country: country.value ? '' : 'Country is required',
  company: company.value.trim() ? '' : 'Company name is required',
}))
const shown = (key: 'email' | 'country' | 'company') => (tried.value && problems.value[key] ? [problems.value[key]] : [])

function submit() {
  tried.value = true
  if (Object.values(problems.value).some(Boolean)) return
  emit('submit', { email: email.value.trim(), country: country.value!, company: company.value.trim() })
}
</script>

<template>
  <div class="trial-start">
    <div class="trial-start__pitch">
      <span class="trial-start__eyebrow">Free trial</span>
      <h1 class="trial-start__title">One platform. Everything you need to scale.</h1>
      <p class="trial-start__lede">A connected platform means less complexity, more efficiency, and more room to grow. Start your free trial to see what it can do for your business.</p>
      <ul class="trial-start__benefits">
        <li v-for="benefit in BENEFITS" :key="benefit">
          <v-icon size="18" color="primary">circle-check</v-icon>
          {{ benefit }}
        </li>
      </ul>
    </div>

    <v-card flat border rounded="lg" class="mp-card-inset--spacious trial-start__card">
      <h2 class="trial-start__card-title">Create your free account</h2>

      <MpAlert v-if="existing" tone="info" title="An account already exists for this email" class="mb-4">
        Sign in to pick up where you left off.
        <template #actions>
          <v-btn size="small" variant="text" class="text-none" @click="emit('resume')">Sign in</v-btn>
        </template>
      </MpAlert>

      <form novalidate @submit.prevent="submit">
        <MpFormGrid :cols="1">
          <v-text-field v-model="email" label="Work email *" type="email" autocomplete="email" placeholder="you@company.com" :error-messages="shown('email')" autofocus />
          <v-autocomplete v-model="country" :items="COUNTRIES" label="Country *" autocomplete="country-name" :error-messages="shown('country')" />
          <v-text-field v-model="company" label="Company name *" autocomplete="organization" :error-messages="shown('company')" />
        </MpFormGrid>
        <v-btn type="submit" color="primary" variant="flat" size="large" block class="text-none mt-6" :loading="submitting">Start your free trial</v-btn>
      </form>

      <p class="trial-start__fine">No credit card required. No commitment.</p>
      <p class="trial-start__fine">Already have an account? <a class="mp-link" :href="signIn">Sign in</a></p>
    </v-card>
  </div>
</template>

<style scoped lang="scss">
.trial-start {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, var(--mp-component-dialog-width-sm));
  align-items: center;
  gap: var(--mp-space-64);
  max-width: var(--mp-layout-contentMaxWidth);
  min-height: 100%;
  margin: 0 auto;
}

.trial-start__eyebrow {
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgb(var(--v-theme-primary));
}

.trial-start__title {
  margin: var(--mp-space-12) 0 var(--mp-space-16);
  max-width: 14em;
  font-size: var(--mp-fontSize-40);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: -0.02em;
  line-height: 1.15;
  color: var(--text-primary);
}

.trial-start__lede {
  max-width: 34em;
  color: var(--text-secondary);
  line-height: 1.6;
}

.trial-start__benefits {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  margin: var(--mp-space-24) 0 0;
  padding: 0;
  list-style: none;
  color: var(--text-primary);
}

.trial-start__benefits li {
  display: flex;
  align-items: center;
  gap: var(--mp-space-10);
}

.trial-start__card-title {
  margin: 0 0 var(--mp-space-20);
  font-size: var(--mp-fontSize-20);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--text-primary);
}

.trial-start__fine {
  margin: var(--mp-space-16) 0 0;
  text-align: center;
  font-size: var(--mp-fontSize-13);
  color: var(--text-secondary);
}

@media (max-width: ($mp-layout-breakpointSplit - 0.02px)) {
  .trial-start {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--mp-space-32);
  }

  .trial-start__title {
    font-size: var(--mp-fontSize-28);
  }
}
</style>
