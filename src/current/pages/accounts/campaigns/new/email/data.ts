// The New Email Campaign wizard's words and sample data (docs/current-app/specs/email-campaign-wizard.md).
// Lists, segments, journeys and contents come read-only from the replica's own lists; the account has
// no brands and no secure lists, so those selects are empty. Tags, tables and the list's sender
// settings are fictional and local.
import type { TreeItem } from '@/components/transitional/MpTreeDropdown.vue'
import { SAMPLE_TODAY } from '../../../../../kit/seed'
import { contentRows } from '../../../contents/data'
import { journeyRows } from '../../../journeys/data'
import { listRows } from '../../../lists/data'
import { segmentRows } from '../../../segments/data'

/** The six screens, in order. Spam Check shares step 3 and Review step 4. */
export type Screen = 'details' | 'contacts' | 'content' | 'spam' | 'schedule' | 'review'
export const STEPS: string[] = ['Details', 'Contacts', 'Content', 'Schedule']
export const STEP_OF: Record<Screen, number> = { details: 1, contacts: 2, content: 3, spam: 3, schedule: 4, review: 4 }

/** An option of an audience select: its name with its contact count, as live writes it. */
export interface Option {
  title: string
  value: string
}
const option = (kind: string, id: number, name: string, contacts: number): Option => ({
  title: `${name} (${contacts})`,
  value: `${kind}-${id}`,
})

export const LIST_OPTIONS: Option[] = listRows.map((row) => option('list', row.id, row.name, row.emailSubscribers))
export const SEGMENT_OPTIONS: Option[] = segmentRows.map((row) => option('segment', row.id, row.name, row.contacts))
export const TABLE_OPTIONS: Option[] = [
  option('table', 1, 'Loyalty members', 48),
  option('table', 2, 'Store customers', 112),
]
export const JOURNEY_OPTIONS: Option[] = journeyRows.map((row) => option('journey', row.id, row.name, row.contacts))
export const NO_OPTIONS: Option[] = []
export const NO_BRANDS: string[] = []

/** The account's email contents by name, each once (the sample list repeats some names). */
export const CONTENT_NAMES: string[] = [...new Set(contentRows.map((row) => row.name))]

export const LANGUAGES: string[] = ['English', 'Spanish', 'French', 'German']
/** Review shows the language's code, as live does. */
export const LANGUAGE_CODE: Record<string, string> = { English: 'en', Spanish: 'es', French: 'fr', German: 'de' }

export interface Sender {
  fromName: string
  fromEmail: string
  replyTo: string
  language: string
  address: string
}
/** A list's own sender settings, which picking the list fills in. The shop sends VIP mail and reminders from their own desks. */
const SENDERS: Record<string, Pick<Sender, 'fromName' | 'fromEmail'>> = {
  'VIP customers': { fromName: 'Scooter Village VIP', fromEmail: 'vip@example.com' },
  'Service reminders': { fromName: 'Scooter Village Service', fromEmail: 'service@example.com' },
}
export const LIST_SENDER: Record<string, Sender> = Object.fromEntries(listRows.map((row) => [`list-${row.id}`, {
  ...(SENDERS[row.name] ?? { fromName: 'Scooter Village', fromEmail: 'news@example.com' }),
  replyTo: 'hello@example.com',
  language: 'English',
  address: '120 Harbor Street, Portland, OR 97201',
}]))

/** Fictional campaign tags, two of them with tags inside. */
export const CAMPAIGN_TAGS: TreeItem[] = [
  { id: 'seasonal', title: 'Seasonal', children: [
    { id: 'black-friday', title: 'Black Friday' },
    { id: 'holiday', title: 'Holiday' },
    { id: 'spring-sale', title: 'Spring Sale' },
  ] },
  { id: 'newsletter', title: 'Newsletter', children: [
    { id: 'weekly', title: 'Weekly' },
    { id: 'monthly', title: 'Monthly' },
  ] },
  { id: 'promotions', title: 'Promotions' },
  { id: 'product-launch', title: 'Product launch' },
]

export const SCHEDULE_METHODS: string[] = ['Send Now', 'Priority Send', 'Time Zone Optimization', 'Recurring']
export const REPEAT_UNITS: string[] = ['Day', 'Week', 'Month', 'Year']
export const WEEKDAYS: string[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** Live's ⓘ texts, verbatim. */
export const TIPS = {
  preheader: 'Enter a short summary text that follows the subject line when the email is viewed from the inbox.',
  tag: 'You can assign multiple tags to your campaign. Tags are useful for custom reporting.',
  previewLink: 'If you are having trouble viewing this email, click here.',
  dynamicPreview: 'The content previewed will be from a contact selected from your targeted audience. If you are targeting to a very complex segment, then the screen may timeout.',
  preSend: 'Enabling early pre-send calculation will start calculating audience 3 hours ahead of scheduled send time to ensure campaigns are not delayed.',
}
export const SCHEDULE_TIP: { method: string; text: string }[] = [
  { method: 'Send Now', text: 'Send the campaign now.' },
  { method: 'Priority Send', text: 'Send the campaign to your most engaged contacts first.' },
  { method: 'One-Time/Time Zone Optimization', text: 'Send the campaign to your contacts as per their time zone.' },
  { method: 'Send-Time Optimization', text: "Send the campaign at your contacts' best time or best day or both based on their email opening habits. In absence of prior history, the campaign is sent at the date and time selected in the date picker." },
  { method: 'Conversion-Time Optimization', text: "Send the campaign at your contacts' best time or best day or both based on their online purchase habits. In absence of prior history, the campaign is sent at the date and time selected in the date picker." },
  { method: 'Recurring', text: 'Send the recurring campaign by creating a schedule.' },
]

/** Everything the wizard holds while it is open. Nothing is kept after it. */
export interface WizardForm {
  name: string
  subject: string
  preheader: string
  tags: string[]
  segments: string[]
  tables: string[]
  lists: string[]
  brand: string | null
  sender: Sender
  suppressLists: string[]
  suppressJourneys: string[]
  suppressSegments: string[]
  suppressSecureLists: string[]
  content: string | null
  previewLink: boolean
  dynamicPreview: boolean
  method: string | null
  date: string
  time: string
  preSend: boolean
  recurrence: 'week' | 'every'
  weekdays: string[]
  weekTime: string
  repeatUnit: string | null
  repeatTime: string
  testSubject: string
  testEmails: string[]
  testLists: string[]
}

export function newForm(): WizardForm {
  return {
    name: '', subject: '', preheader: '', tags: [],
    segments: [], tables: [], lists: [], brand: null,
    sender: { fromName: '', fromEmail: '', replyTo: '', language: 'English', address: '' },
    suppressLists: [], suppressJourneys: [], suppressSegments: [], suppressSecureLists: [],
    content: null, previewLink: false, dynamicPreview: false,
    method: null, date: '', time: '', preSend: false,
    recurrence: 'week', weekdays: [], weekTime: '00:00', repeatUnit: null, repeatTime: '00:00',
    testSubject: '', testEmails: [], testLists: [],
  }
}

const pad = (n: number) => String(n).padStart(2, '0')
/** "Day and Time" for Send Now: the sample today, as live writes it ("15/12/2026 09:30"). */
export const NOW_TEXT = `${pad(SAMPLE_TODAY.getDate())}/${pad(SAMPLE_TODAY.getMonth() + 1)}/${SAMPLE_TODAY.getFullYear()} ${pad(SAMPLE_TODAY.getHours())}:${pad(SAMPLE_TODAY.getMinutes())}`

/** How many lists, segments and tables the campaign goes to: live's Next waits for one. */
export const audienceOf = (form: WizardForm) => form.lists.length + form.segments.length + form.tables.length
/** The contacts the chosen lists, segments and tables hold, as each option counts them. */
export function contactsIn(...chosen: string[][]): number {
  const ids = chosen.flat()
  return [...LIST_OPTIONS, ...SEGMENT_OPTIONS, ...TABLE_OPTIONS]
    .filter((option) => ids.includes(option.value))
    .reduce((sum, option) => sum + Number(/\((\d+)\)$/.exec(option.title)?.[1] ?? 0), 0)
}
/** The methods that go out at a chosen date and time. */
export const isDated = (method: string | null) => method === 'Priority Send' || method === 'Time Zone Optimization'
