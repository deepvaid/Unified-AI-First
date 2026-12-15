// Text Campaigns' rows: sample campaigns with the live statuses (docs/current-app/specs/text-campaigns.md).
import { ago, liveDateTime } from '../../../kit/seed'

export type SmsStatus = 'Draft' | 'Delivered'
export interface SmsRow {
  id: number
  name: string
  contacts: number
  sends: number
  replies: number
  clicks: number
  status: SmsStatus
  sentAt: string
  updatedAt: string
}

export const smsRows: SmsRow[] = [
  { id: 1, name: 'Holiday Pickup Reminder', contacts: 1, sends: 0, replies: 0, clicks: 0, status: 'Draft', sentAt: '', updatedAt: liveDateTime(ago(13, 40)) },
  { id: 2, name: 'Test Send', contacts: 1, sends: 1, replies: 0, clicks: 0, status: 'Delivered', sentAt: liveDateTime(ago(116, 30)), updatedAt: liveDateTime(ago(116, 30)) },
]

/** The live status select, in its order. */
export const SMS_STATUS_OPTIONS = ['All', 'Sending', 'Scheduled', 'Draft', 'Journey', 'Paused', 'Delivered', 'Stopped'] as const
export type SmsStatusOption = (typeof SMS_STATUS_OPTIONS)[number]
