import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { browserStorage } from '@/stores/demoKeep'
import {
  GUEST_DISPLAY_NAME,
  GUEST_FIRST_NAME,
  firstNameOf,
  initialsOf,
  normalizeVisitorName,
  readVisitorName,
  writeVisitorName,
} from '@/visitor/visitorName'

/**
 * Languages the backoffice can be shown in. `label` is the language's own name, which is how a
 * speaker looks for it; `english` is shown beside it. No flags: a flag is a country, not a language.
 */
export const LANGUAGES = [
  { code: 'en-US', label: 'English (US)', english: 'English' },
  { code: 'fr', label: 'Français', english: 'French' },
  { code: 'de', label: 'Deutsch', english: 'German' },
  { code: 'es', label: 'Español', english: 'Spanish' },
] as const

export type LanguageCode = (typeof LANGUAGES)[number]['code']

export const useUserProfile = defineStore('userProfile', () => {
  // No photo until one is uploaded: the avatar is the visitor's initials, or a person icon for a guest.
  const avatarUrl = ref<string>('')
  const hasAvatar = computed(() => avatarUrl.value.length > 0)
  const objectUrl = ref<string | null>(null)

  // The visitor: whoever is using this browser. The prototype is shared as a link, so the person signed
  // in is the person who opened it. Their name is asked on the link's first screen (or arrives on a
  // `?name=` link), kept in the browser, and read from here by every greeting, avatar and "by you" row.
  // Someone who opens an app page by its own address has given none yet, and is a guest.
  // The rules for a name are in src/visitor/visitorName.ts; a browser that blocks storage keeps the
  // name in these refs for the page.
  const visitorName = ref<string | null>(readVisitorName(browserStorage()))

  const isGuest = computed(() => visitorName.value === null)
  /** The name in full: "Sarah Connor", or "Guest". */
  const displayName = computed(() => visitorName.value ?? GUEST_DISPLAY_NAME)
  /** The one word a greeting says: "Sarah", or "there". */
  const firstName = computed(() => (visitorName.value ? firstNameOf(visitorName.value) : GUEST_FIRST_NAME))
  /** Up to two initials for an avatar; empty for a guest, who gets a person icon. */
  const initials = computed(() => (visitorName.value ? initialsOf(visitorName.value) : ''))

  // The signed-in user's own language (mock). One value behind the user-menu switch and the
  // profile setting, so the two cannot disagree. The prototype stores the choice; it does not
  // translate its copy.
  const language = ref<LanguageCode>('en-US')
  const currentLanguage = computed(() => LANGUAGES.find((entry) => entry.code === language.value) ?? LANGUAGES[0])

  function setLanguage(code: LanguageCode) {
    language.value = code
  }

  function setAvatar(url: string) {
    if (objectUrl.value) URL.revokeObjectURL(objectUrl.value)
    objectUrl.value = url.startsWith('blob:') ? url : null
    avatarUrl.value = url
  }

  /** Takes a name if it is one (see `normalizeVisitorName`). Says whether it did. */
  function setName(raw: string): boolean {
    const name = normalizeVisitorName(raw)
    if (!name) return false
    visitorName.value = name
    writeVisitorName(browserStorage(), name)
    return true
  }

  /** "Not you?": forget the name, and ask again. */
  function clearName() {
    visitorName.value = null
    writeVisitorName(browserStorage(), null)
  }

  function clearAvatar() {
    if (objectUrl.value) URL.revokeObjectURL(objectUrl.value)
    objectUrl.value = null
    avatarUrl.value = ''
  }

  return {
    avatarUrl, hasAvatar, setAvatar, clearAvatar,
    firstName, displayName, initials, isGuest, setName, clearName,
    language, currentLanguage, setLanguage,
  }
})
