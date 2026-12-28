<script setup lang="ts">
// The live app's two line drawings on Create New Campaign: a letter in its envelope, and a phone cut in
// two for A/B. Drawn in the text colour on the card's own surface, so they follow the theme.
defineProps<{ type: 'email' | 'ab' }>()
</script>

<template>
  <svg v-if="type === 'email'" class="campaign-art" viewBox="0 0 97 98" aria-hidden="true">
    <g transform="translate(2 2)" class="campaign-art__sheet">
      <path d="M47,75 L13,55.13 C13,54.95 14.91,53.4 17.77,51.09 C27.24,43.47 47,28 47,28 C47,28 66.76,43.47 76.15,51.03 C79.06,53.36 81,54.94 81,55.13 L47,75 Z" />
      <path d="M61.11,19 L24.66,19 C21.53,19 19,21.56 19,24.71 L19,80.29 C19,83.44 21.53,86 24.66,86 L70.34,86 C73.47,86 76,83.44 76,80.29 L76,34.01 L61.11,19 Z" />
      <path d="M63,27.82 C63,30.13 64.87,32 67.18,32 L74,32 L63,21 L63,27.82 Z" />
      <path d="M28.5,35.5 H59.5 M28.5,44.5 H59.5 M28.5,51.5 H45.5" stroke-linecap="round" />
      <path d="M81,57 L81,89.83 C81,92.12 79.14,94 76.86,94 L17.13,94 C14.85,94 13,92.12 13,89.83 L13,57 L47,77.18 L81,57 Z" />
      <path d="M57.35,71 L46.5,77.42 L35.65,71 L14,92.71 C14.74,93.5 15.79,94 16.96,94 L76.04,94 C77.2,94 78.25,93.5 79,92.71 L57.35,71 Z" />
    </g>
  </svg>
  <svg v-else class="campaign-art" viewBox="0 0 47 90" aria-hidden="true">
    <path
      fill="currentColor"
      transform="translate(9.667 2.402)"
      d="M33.34,21.86 L27.15,21.86 L30.29,13.24 L30.85,13.24 C32.17,13.24 33.34,14.33 33.34,15.72 Z M33.34,65.42 L11.3,65.42 L26.02,24.97 L33.34,24.97 Z M33.26,78.24 C33.34,79.56 32.25,80.64 30.85,80.64 L5.76,80.64 L10.14,68.61 L33.26,68.61 Z M31.44,10.08 L34.02,3 C34.35,2.08 33.88,1.06 32.96,0.72 C32.03,0.39 31.01,0.86 30.68,1.79 L0.49,84.73 C0.15,85.65 0.63,86.67 1.55,87 C1.75,87.08 1.96,87.11 2.16,87.11 C2.89,87.11 3.57,86.66 3.83,85.94 L4.63,83.75 L30.85,83.75 C33.96,83.75 36.45,81.27 36.45,78.16 L36.52,15.65 C36.52,12.71 34.3,10.34 31.44,10.08 Z"
    />
    <path
      fill="currentColor"
      transform="translate(0 0.846)"
      d="M5.59,75.31 C4.27,75.31 3.11,74.22 3.11,72.83 L3.11,63.27 L10,63.27 L5.62,75.31 Z M3.18,19.63 L25.88,19.63 L11.16,60.09 L3.18,60.09 Z M3.18,10.31 C3.18,8.99 4.27,7.91 5.59,7.91 L30.15,7.91 L27.01,16.53 L3.18,16.53 Z M34.87,0.15 C33.95,-0.19 32.92,0.29 32.59,1.21 L31.31,4.72 L5.59,4.72 C2.5,4.72 0,7.23 0,10.31 L0,72.83 C0,75.55 1.95,77.81 4.53,78.31 L2.37,84.23 C2.04,85.15 2.51,86.17 3.43,86.51 C3.63,86.58 3.84,86.62 4.04,86.62 C4.77,86.62 5.45,86.17 5.71,85.45 L35.93,2.43 C36.27,1.51 35.79,0.48 34.87,0.15 Z"
    />
  </svg>
</template>

<style scoped>
.campaign-art {
  height: var(--mp-space-80);
  color: var(--on-surface);
}

/* Each sheet hides what is behind it, as on the live drawing. */
.campaign-art__sheet {
  fill: rgb(var(--v-theme-surface));
  stroke: currentColor;
  stroke-width: 3;
}
</style>
