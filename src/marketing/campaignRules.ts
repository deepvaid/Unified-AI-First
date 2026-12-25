// What a campaign needs before it can be sent or scheduled, and how many contacts it goes to. The
// wizards' steps, their final button and the campaigns list all ask here, so no path lets out what
// another would stop.
//
// Pure: node:test loads it (tests/marketing/campaignRules.test.ts).

import type { AbSplitGroup, CampaignDraftInput } from '../stores/useCampaigns'
import type { SmsCampaign } from '../stores/useSms'

// ── Status ───────────────────────────────────────────────────────────────────

/** Waiting to go out: it can still be paused or edited. */
export const isWaiting = (status: string): boolean => status === 'Scheduled' || status === 'Recurring'

/** A campaign that has started sending can't be changed any more. */
export const isEditable = (status: string): boolean => status === 'Draft' || isWaiting(status)

/** How long a campaign made here reads Sending before it reads Sent. */
export const SENDING_MINUTES = 3

export interface SendTiming {
  status: string
  /** When it was sent, or when the date it was scheduled for came. */
  sentAt?: string
}

/** A picked date ("2026-12-24") and time ("09:00"). */
interface SendAt { date?: string | null; time?: string | null }

const sendTime = ({ date, time }: SendAt): number => Date.parse(`${date}T${time || '00:00'}`)

/** The split group that goes out first, by its own date and time. */
export const firstToSend = <T extends SendAt>(groups: T[]): T | undefined =>
  groups.filter((g) => g.date).sort((a, b) => sendTime(a) - sendTime(b))[0]

/**
 * Where a campaign made here stands `now`: a scheduled one starts sending at its date and time (on this
 * browser's clock, as the wizard checks it), and one that is sending is sent a few minutes later.
 * One with split groups (`groups`) starts with the first of them and is sent after the last.
 * `null` when nothing has changed. One saved as Sending before the time was kept has long gone out.
 */
export function sendProgress(campaign: SendTiming, schedule: SendAt & { groups?: SendAt[] }, now: Date): { status: 'Sending' | 'Sent'; sentAt?: string } | null {
  const { status } = campaign
  if (status !== 'Scheduled' && status !== 'Sending') return null
  const groups = schedule.groups?.filter((g) => g.date) ?? []
  const start = status === 'Scheduled' ? sendTime(firstToSend(groups) ?? schedule) : campaign.sentAt ? Date.parse(campaign.sentAt) : 0
  if (Number.isNaN(start) || start > now.getTime()) return null
  const last = Math.max(start, ...groups.map(sendTime))
  const reached = now.getTime() - last < SENDING_MINUTES * 60_000 ? 'Sending' : 'Sent'
  if (reached === status) return null
  return { status: reached, ...(start ? { sentAt: new Date(start).toISOString() } : {}) }
}

/** Sent, with figures to show: one sent here has none, and is left out of every rate, total and chart. */
export const hasResults = (campaign: { status: string; metrics: { sent: number } }): boolean =>
  campaign.status === 'Sent' && campaign.metrics.sent > 0

// ── Audience ─────────────────────────────────────────────────────────────────

/** A list, segment, table, journey or secure list a campaign goes to, or leaves out. */
export interface AudienceSource {
  kind: 'list' | 'segment' | 'table' | 'journey' | 'secure'
  id: number
  name: string
  count: number
}

export interface AudienceReach {
  contacts: number
  /** Some of these contacts may be in two sources, or in a suppressed one: `contacts` is the most it can be. */
  upTo: boolean
  /** How many of the chosen sources still receive it. */
  sources: number
}

/** A source that is also suppressed receives nothing. */
export function audienceReach(chosen: AudienceSource[], suppressed: AudienceSource[]): AudienceReach {
  const left = chosen.filter((s) => !suppressed.some((out) => out.kind === s.kind && out.id === s.id))
  const contacts = left.reduce((sum, s) => sum + s.count, 0)
  const holding = left.filter((s) => s.count > 0).length
  return { contacts, upTo: holding > 1 || (holding === 1 && suppressed.some((s) => s.count > 0)), sources: left.length }
}

/** "312 contacts", or "up to 312 contacts" when the overlap isn't known. */
export const reachText = (reach: Pick<AudienceReach, 'contacts' | 'upTo'>): string =>
  `${reach.upTo ? 'up to ' : ''}${reach.contacts.toLocaleString('en-US')} contact${reach.contacts === 1 ? '' : 's'}`

/** Of the numbers a draft was saved with, those that can still be chosen: a list that was deleted reads as not chosen. */
export const stillThere = (ids: number[], choices: { value: number }[]): number[] => ids.filter((id) => choices.some(({ value }) => value === id))

export const sentence = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

/** The names in one line, e.g. the audience in a table cell: "VIP Members", "VIP Members, Repeat Buyers", "VIP Members +3 more". */
export function audienceSummary(names: string[]): string {
  return names.length > 2 ? `${names[0]} +${names.length - 1} more` : names.join(', ')
}

// ── Content ──────────────────────────────────────────────────────────────────

/** Whether a campaign, or one of its split groups, sends one of these contents. */
export const usesContent = (input: Pick<CampaignDraftInput, 'contentId' | 'splitGroups'>, ids: number[]): boolean =>
  [input.contentId, ...(input.splitGroups ?? []).map((g) => g.contentId)].some((id) => id !== null && ids.includes(id))

/** What deleting content does to the scheduled campaigns that send it; empty when there are none. */
export function contentDeletionNote(names: string[]): string[] {
  if (names.length === 0) return []
  return [names.length === 1
    ? `“${names[0]}” is scheduled with content you’re deleting. It becomes a draft and won’t send until you choose other content and schedule it again.`
    : `${names.length} campaigns are scheduled with content you’re deleting: ${audienceSummary(names)}. They become drafts and won’t send until you choose other content and schedule them again.`]
}

// ── Dates ────────────────────────────────────────────────────────────────────

/** Whether a picked date ("2026-12-24") and time ("09:00") are already behind us, on this browser's clock. */
export function isPastSend(date: string, time: string, now: Date): boolean {
  return Date.parse(`${date}T${time || '00:00'}`) <= now.getTime()
}

export const PAST_SEND = 'That date and time have already passed. Pick a later one.'

// ── What is missing ──────────────────────────────────────────────────────────

export interface CampaignGap {
  /** The wizard step that fixes it (1-based). */
  step: number
  message: string
}

const blank = (value: string | null | undefined): boolean => !value?.trim()

const NO_CONTACTS = 'Nobody would receive this campaign. Choose an audience with at least 1 contact that isn’t suppressed.'

/** Steps: 1 Details, 2 Contacts, 3 Content, 4 Schedule. Empty when the campaign can go out. */
export function emailCampaignGaps(input: CampaignDraftInput, reach: AudienceReach, now: Date): CampaignGap[] {
  const gaps: CampaignGap[] = []
  const need = (step: number, missing: boolean, message: string) => { if (missing) gaps.push({ step, message }) }

  need(1, blank(input.name), 'Add a campaign name.')
  need(1, blank(input.subject), 'Add a subject line.')

  const chosen = input.audienceListIds.length + input.audienceSegmentIds.length + input.audienceTableIds.length
  need(2, chosen === 0, 'Select at least one list, segment, or table.')
  need(2, chosen > 0 && reach.contacts === 0, NO_CONTACTS)
  need(2, [input.senderName, input.senderEmail, input.replyTo, input.address].some(blank), 'Complete the sender details.')

  need(3, input.contentId === null, 'Choose the email content.')

  const method = input.scheduleMethod
  if (!method) need(4, true, 'Choose a send method.')
  else if (method === 'recurring') {
    const { mode, days, time } = input.recurring ?? { mode: 'day-of-week', days: [], time: '' }
    need(4, blank(time) || (mode === 'day-of-week' && days.length === 0), 'Pick at least one weekday and a time.')
  } else if (method !== 'send_now') {
    if (!input.scheduleDate || !input.scheduleTime) need(4, true, 'Pick a send date and time.')
    else need(4, isPastSend(input.scheduleDate, input.scheduleTime, now), PAST_SEND)
  }
  return gaps
}

export function splitGroupComplete(group: AbSplitGroup): boolean {
  return ![group.name, group.subject, group.fromName, group.date, group.time].some(blank)
    && group.contentId !== null && (group.sizePercent ?? 0) > 0
}

/** Steps: 1 Campaign information, 2 Split groups. The groups' dates only count when it is scheduled. */
export function abCampaignGaps(input: CampaignDraftInput, reach: AudienceReach, now: Date): CampaignGap[] {
  const gaps: CampaignGap[] = []
  const need = (step: number, missing: boolean, message: string) => { if (missing) gaps.push({ step, message }) }
  const groups = input.splitGroups ?? []

  need(1, blank(input.name), 'Add a campaign name.')
  need(1, [input.senderEmail, input.replyTo].some(blank), 'Add the sender emails.')
  need(1, blank(input.address), 'Add a postal address.')
  const chosen = input.audienceListIds.length + input.audienceSegmentIds.length
  need(1, chosen === 0, 'Select at least one list or segment.')
  need(1, chosen > 0 && reach.contacts === 0, NO_CONTACTS)

  need(2, !input.winningCriteria, 'Choose a winning criteria.')
  need(2, groups.reduce((sum, g) => sum + (g.sizePercent ?? 0), 0) > 100, 'Split group sizes cannot exceed 100%.')
  need(2, groups.length < 2 || !groups.every(splitGroupComplete), 'Every split-group field is required, with two or more groups.')
  const late = input.scheduleMethod === 'send_now' ? undefined : groups.find((g) => g.date && isPastSend(g.date, g.time, now))
  need(2, !!late, `${late?.name}: ${PAST_SEND.charAt(0).toLowerCase()}${PAST_SEND.slice(1)}`)
  return gaps
}

export type SmsCampaignInput = Pick<SmsCampaign, 'name' | 'message' | 'audience' | 'optOutConfirmed' | 'scheduleType' | 'scheduleDate' | 'scheduleTime'>

/** Steps: 1 Message, 2 Compliance. `contacts` is how many of the audience would get it. */
export function smsCampaignGaps(input: SmsCampaignInput, now: Date, contacts = Infinity): CampaignGap[] {
  const gaps: CampaignGap[] = []
  const need = (step: number, missing: boolean, message: string) => { if (missing) gaps.push({ step, message }) }

  need(1, blank(input.name) || blank(input.message), 'Add a campaign name and message to continue.')
  need(2, !input.optOutConfirmed, 'Confirm the opt-out disclosure to continue.')
  need(2, blank(input.audience), 'Choose an audience to continue.')
  need(2, contacts === 0, 'Nobody would receive this campaign. Choose an audience with at least 1 subscribed contact who has a phone number.')
  if (input.scheduleType === 'scheduled') {
    if (!input.scheduleDate || !input.scheduleTime) need(2, true, 'Pick a send date and time to continue.')
    else need(2, isPastSend(input.scheduleDate, input.scheduleTime, now), PAST_SEND)
  }
  return gaps
}
