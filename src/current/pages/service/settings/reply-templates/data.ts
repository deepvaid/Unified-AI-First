export interface TemplateRow {
  id: number
  name: string
}

const NAMES = [
  'Ticket Acknowledgement',
  'Agent Customer Replies',
  'Agent Ticket Closed',
  'Agent Assigned',
  'Agent Ticket Updated',
  'Cc Ticket Closed',
  'Cc Agent Replied',
  'Cc Ticket Created',
  'Customer Ticket Closed',
  'Customer Agent Replied',
  'Customer Ticket Created',
  'Customer Agent Assigned',
]

export const templateRows: TemplateRow[] = NAMES.map((name, i) => ({ id: i + 1, name }))

// Live shows two menus, Ticket and Contact; the design system's one Insert tag menu holds both groups.
export const TAG_GROUPS = [
  {
    title: 'Ticket',
    tags: ['Ticket number', 'Subject', 'Status', 'Ticket Url Link', 'Priority', 'Agent name', 'Agent email'].map((label) => ({
      key: `TICKET_${label.toUpperCase().replace(/\s+/g, '_')}`,
      label,
    })),
  },
  {
    title: 'Contact',
    tags: ['First name', 'Last name', 'Full name', 'Contact Phone number', 'Contact Email'].map((label) => ({
      key: `CONTACT_${label.toUpperCase().replace(/\s+/g, '_')}`,
      label,
    })),
  },
]
