// The themes a partner makes for Maropost stores: versions sent in as a ZIP file, their review, and which one the
// theme store has. The statuses are the ones today's portal uses. Pure, see model.ts.

import type { PartnerLook } from './model.ts'

export type ThemeStatus = 'Submitted' | 'In review' | 'Changes requested' | 'Approved' | 'Published' | 'Unpublished' | 'Rejected'
export const THEME_STATUSES: ThemeStatus[] = ['Submitted', 'In review', 'Changes requested', 'Approved', 'Published', 'Unpublished', 'Rejected']

export interface ThemeVersion {
  /** "1.4.0". */
  version: string
  /** What is new in it. */
  notes: string
  file: { name: string; size: number }
  /** The day it was sent in, as yyyy-mm-dd. */
  sent: string
}

export interface ThemeEvent {
  date: string
  status: ThemeStatus
  note?: string
}

export interface PartnerTheme {
  id: string
  name: string
  industry: string
  summary: string
  look: PartnerLook
  /** Its home page: a drawing (appArt.ts), or a file. */
  picture: string
  /** Where the newest version stands. */
  status: ThemeStatus
  /** Newest first. */
  versions: ThemeVersion[]
  /** The version stores can use, '' while there is none. */
  live: string
  /** What Maropost asked for, or why it said no. It stays while a newer version waits, for whoever reads that one. */
  note: string
  /** Newest first. */
  events: ThemeEvent[]
  /** Stores that use it. */
  stores: number
}

export const THEME_FILE_MAX = 100 * 1024 * 1024

export const newest = (theme: PartnerTheme): ThemeVersion => theme.versions[0]!

const parts = (version: string): number[] => version.split('.').map(Number)
export const isVersion = (version: string): boolean => /^\d+\.\d+\.\d+$/.test(version.trim())

/** Whether one version comes after another: 1.10.0 after 1.9.0. */
export function isAfter(version: string, before: string): boolean {
  const [a, b] = [parts(version), parts(before)]
  const at = [0, 1, 2].find((index) => a[index] !== b[index])
  return at !== undefined && a[at]! > b[at]!
}

/** The number to propose for the next one: "1.4.2" gives "1.5.0". */
export function nextVersion(version: string): string {
  const [major = 1, minor = 0] = parts(version)
  return `${major}.${minor + 1}.0`
}

export interface ThemeForm {
  name: string
  industry: string
  summary: string
  version: string
  notes: string
  file: { name: string; size: number } | null
}

export const blankTheme = (): ThemeForm => ({ name: '', industry: '', summary: '', version: '1.0.0', notes: '', file: null })

export function themeFileProblem(file: ThemeForm['file']): string {
  if (!file) return 'Add the theme as a ZIP file.'
  if (!/\.zip$/i.test(file.name)) return 'This is not a ZIP file.'
  return file.size > THEME_FILE_MAX ? 'The file is larger than 100 MB.' : ''
}

type Problems = Partial<Record<keyof ThemeForm, string>>
const kept = (problems: Problems): Problems => Object.fromEntries(Object.entries(problems).filter(([, text]) => text))

/** What the form still needs for a new theme, or for a new version of `of`. */
export function themeProblems(form: ThemeForm, themes: readonly PartnerTheme[], of?: PartnerTheme): Problems {
  const version = form.version.trim()
  const last = of ? newest(of).version : ''
  const shared: Problems = {
    version: !isVersion(version) ? 'Write it as three numbers, such as 1.0.0.' : last && !isAfter(version, last) ? `Choose a number after ${last}.` : '',
    file: themeFileProblem(form.file),
  }
  if (of) return kept({ ...shared, notes: form.notes.trim() ? '' : 'Say what is new, for the reviewer and for stores.' })
  const name = form.name.trim()
  return kept({
    ...shared,
    name: !name ? 'Enter a name.' : themes.some((theme) => theme.name.toLowerCase() === name.toLowerCase()) ? 'You already have a theme with this name.' : '',
    industry: form.industry ? '' : 'Choose who it is for.',
    summary: form.summary.trim() ? '' : 'Write one line about it.',
  })
}

const moved = (theme: PartnerTheme, status: ThemeStatus, date: string, note?: string): PartnerTheme =>
  ({ ...theme, status, events: [{ date, status, ...(note && { note }) }, ...theme.events] })

const versionOf = (form: ThemeForm, today: string): ThemeVersion => ({ version: form.version.trim(), notes: form.notes.trim(), file: form.file!, sent: today })

export const newTheme = (id: string, form: ThemeForm, today: string): PartnerTheme => ({
  id,
  name: form.name.trim(),
  industry: form.industry,
  summary: form.summary.trim(),
  look: { hue: 'slate', icon: 'palette' },
  picture: 'art:storefront',
  status: 'Submitted',
  versions: [{ ...versionOf(form, today), notes: form.notes.trim() || 'First version' }],
  live: '',
  note: '',
  events: [{ date: today, status: 'Submitted', note: `Version ${form.version.trim()} sent in` }],
  stores: 0,
})

/** While Maropost has a version, there is no room for another. */
export const canSendVersion = (theme: PartnerTheme): boolean => theme.status !== 'Submitted' && theme.status !== 'In review'

export const sendVersion = (theme: PartnerTheme, form: ThemeForm, today: string): PartnerTheme =>
  canSendVersion(theme)
    ? { ...moved(theme, 'Submitted', today, `Version ${form.version.trim()} sent in`), versions: [versionOf(form, today), ...theme.versions] }
    : theme

/** Takes a version back before anybody reads it: the theme is as it was before that one was sent. Null when it was the only one, as then nothing is left. */
export function withdrawVersion(theme: PartnerTheme): PartnerTheme | null {
  if (theme.status !== 'Submitted') return theme
  const versions = theme.versions.slice(1)
  const events = theme.events.slice(1)
  return versions.length ? { ...theme, status: events[0]!.status, versions, events } : null
}

export const publishTheme = (theme: PartnerTheme, today: string): PartnerTheme =>
  theme.status === 'Approved' || theme.status === 'Unpublished'
    ? { ...moved(theme, 'Published', today, `Version ${newest(theme).version} is in the theme store`), live: newest(theme).version }
    : theme

/** Stores that already use the theme keep it; no new store can choose it. */
export const unpublishTheme = (theme: PartnerTheme, today: string): PartnerTheme =>
  theme.status === 'Published' ? { ...moved(theme, 'Unpublished', today, 'Taken out of the theme store'), live: '' } : theme

/* ── Maropost's side ── */

export const startThemeReview = (theme: PartnerTheme, today: string): PartnerTheme =>
  theme.status === 'Submitted' ? moved(theme, 'In review', today, 'A person is trying it in a sandbox store') : theme

export const approveTheme = (theme: PartnerTheme, today: string): PartnerTheme =>
  theme.status === 'In review' ? { ...moved(theme, 'Approved', today, `Version ${newest(theme).version} is approved`), note: '' } : theme

/** Sends a version back for changes, or says no. Both need a reason; the version in the theme store stays. */
export const sendThemeBack = (theme: PartnerTheme, to: 'Changes requested' | 'Rejected', note: string, today: string): PartnerTheme =>
  theme.status === 'In review' && note.trim() ? { ...moved(theme, to, today, to === 'Rejected' ? 'Not accepted' : 'Maropost asked for changes'), note: note.trim() } : theme
