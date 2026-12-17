// The New A/B Campaign wizard's words and sample data (docs/current-app/specs/ab-campaign-wizard.md).
// Lists, segments, journeys, contents, languages and tags come read-only from the email wizard's own
// data (the replica's sample rows); this wizard lists lists and segments alphabetically, as live does.
import { CAMPAIGN_TAGS, CONTENT_NAMES, JOURNEY_OPTIONS, LANGUAGES, LIST_OPTIONS, NO_OPTIONS, SEGMENT_OPTIONS, TIPS as EMAIL_TIPS, type Option } from '../new/email/data'

export { CAMPAIGN_TAGS, CONTENT_NAMES, LANGUAGES, NO_OPTIONS }

/** Live's stepper shows the two numbers only; the steps are named by live's own headings. */
export const STEPS: string[] = ['Campaign Information', 'Split Groups']

const byName = (a: Option, b: Option) => a.title.localeCompare(b.title)
export const LISTS: Option[] = [...LIST_OPTIONS].sort(byName)
export const SEGMENTS: Option[] = [...SEGMENT_OPTIONS].sort(byName)
export const JOURNEYS: Option[] = JOURNEY_OPTIONS

export const WINNING_CRITERIA: string[] = [
  'Top Choices',
  'Highest Open Rate',
  'Highest Click Rate',
  'Manual Selection',
  'Highest Click-to-Open Rate',
  'Highest Conversion Rate',
]

/** Live's ⓘ texts, verbatim. */
export const TIPS = {
  previewLink: EMAIL_TIPS.previewLink,
  preSend: EMAIL_TIPS.preSend,
}
export const WINNING_TIP: { name: string; text: string }[] = [
  { name: 'Top Choices', text: 'Selects the Subject Line and From Name based on the highest open rate. Content is selected on the highest click rate for the final campaign.' },
  { name: 'Highest Open Rate', text: 'Selects everything based on the highest open rate for the final campaign.' },
  { name: 'Highest Click Rate', text: 'Selects everything based on the highest click rate for the final campaign.' },
  { name: 'Manual', text: 'Lets you select everything at a later stage after viewing reports for the final campaign.' },
  { name: 'Highest Click-to-Open Rate', text: 'Selects everything based on the highest click-to-open rate for the final campaign.' },
  { name: 'Highest Conversion Rate', text: 'Selects everything based on the highest conversion rate for the final campaign.' },
]

/** Live's notices and the Send Test card's line, verbatim. */
export const NOTICES = {
  audience: 'Please select either List or Segment.',
  groups: "All the fields are required for split groups and two or more groups are required for A/B split test. The percentage you don't allocate to split groups will be automatically allocated to the winner group. The sum of allocations should not exceed 100%.",
  sendTest: 'Select contacts to send test email. You can send test email to a maximum 10 emails and a total of 20 contacts in the list(s) added.',
}

/** One split group of step 2. */
export interface SplitGroup {
  id: number
  name: string
  content: string | null
  subject: string
  preheader: string
  fromName: string
  size: string
  date: string
  time: string
}

export function newGroup(id: number): SplitGroup {
  return { id, name: '', content: null, subject: '', preheader: '', fromName: '', size: '', date: '', time: '' }
}

/** Everything the wizard holds while it is open. Nothing is kept after it. */
export interface AbForm {
  name: string
  fromEmail: string
  replyTo: string
  lists: string[]
  segments: string[]
  suppressLists: string[]
  suppressSecureLists: string[]
  suppressSegments: string[]
  suppressJourneys: string[]
  tags: string[]
  address: string
  language: string
  previewLink: boolean
  criteria: string | null
  groups: SplitGroup[]
  testEmails: string[]
  testLists: string[]
  preSend: boolean
}

export function newForm(): AbForm {
  return {
    name: '', fromEmail: '', replyTo: '',
    lists: [], segments: [], suppressLists: [], suppressSecureLists: [], suppressSegments: [], suppressJourneys: [],
    tags: [], address: '', language: 'English', previewLink: false,
    criteria: null, groups: [newGroup(1), newGroup(2)], testEmails: [], testLists: [], preSend: false,
  }
}
