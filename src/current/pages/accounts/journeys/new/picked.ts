// What Journey Selection hands the page it opens, kept in memory as live keeps it (its store's
// `journey/journeyTitle`): a template's title, 'create_from_scratch' or 'build_with_ai'. A page
// loaded by address starts without it, and the template wizard and the scratch form then go back
// to Journey Selection, as live's do.
import { ref } from 'vue'

export const journeyTitle = ref<string | null>(null)
