<script setup lang="ts">
// User Profile › Security: Basic authentication (the password), a divider, then Two-factor
// authentication (the authenticator app and the recovery codes). Each record is a boxed row: its
// icon and name, when it was made, and its button. The buttons start credential flows live, so they
// do nothing here.
import MpListRow from '@/components/MpListRow.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import { SECURITY } from './data'
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-6">
    <section>
      <MpSectionHeader title="Basic authentication" />
      <MpSectionHeader
        title="Password"
        :heading-level="3"
        description="Passwords serve as the first layer of authentication, verifying user identity during login."
      />
      <MpListRow variant="boxed">
        <template #lead><v-icon icon="laptop" aria-hidden="true" /></template>
        <span class="sec-row">
          <span class="font-weight-bold">My Password</span>
          <span><span class="font-weight-bold">Created Date:</span> {{ SECURITY.password }}</span>
        </span>
        <template #trailing><v-btn variant="outlined">Update</v-btn></template>
      </MpListRow>
    </section>

    <v-divider />

    <section>
      <MpSectionHeader title="Two-factor authentication" />
      <MpSectionHeader
        title="Authenticator application"
        :heading-level="3"
        description="Contains time-based OTP used as a second factor during login."
      />
      <MpListRow variant="boxed">
        <template #lead><v-icon icon="smartphone" aria-hidden="true" /></template>
        <span class="sec-row">
          <span class="font-weight-bold">OTP</span>
          <span><span class="font-weight-bold">Created Date:</span> {{ SECURITY.otp }}</span>
        </span>
        <template #trailing><v-btn variant="outlined">Re-configure</v-btn></template>
      </MpListRow>

      <div class="mt-6">
        <MpSectionHeader
          title="Recovery codes"
          :heading-level="3"
          description="These codes can be used to regain your access in case the authenticator application OTP is not available."
        />
        <p class="text-body-2 text-medium-emphasis sec-note">
          <span class="font-weight-bold">Note:</span> Reconfiguring replaces old codes with new ones, making the old ones unusable.
        </p>
        <MpListRow variant="boxed">
          <template #lead><v-icon icon="file-text" aria-hidden="true" /></template>
          <span class="sec-row">
            <span class="font-weight-bold">Recovery codes</span>
            <span><span class="font-weight-bold">Created Date:</span> {{ SECURITY.recoveryCodes }}</span>
          </span>
          <template #trailing><v-btn variant="outlined">Re-configure</v-btn></template>
        </MpListRow>
      </div>
    </section>
  </v-card>
</template>

<style scoped>
/* Live's row: the name at the left, the date from the middle of the row. */
.sec-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: center;
  gap: var(--mp-space-16);
}

/* The note line sits under its heading's helper line, before the row. */
.sec-note {
  margin-top: calc(-1 * var(--mp-space-8));
  margin-bottom: var(--mp-space-16);
}
</style>
