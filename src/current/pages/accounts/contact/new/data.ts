// New Contact's choices: the account's one list and one tag (as on Contact Lists and Contact Tags),
// the custom field types in live's order, and the journey toggle's tooltip as live words it.
export const ACCOUNT_LISTS = ['Newsletter']
export const ACCOUNT_TAGS = ['sample.tag@example.com']

export type FieldType = 'String' | 'Integer' | 'Boolean' | 'Datetime' | 'Text' | 'Float'
export const FIELD_TYPES: FieldType[] = ['String', 'Integer', 'Boolean', 'Datetime', 'Text', 'Float']

export interface CustomField {
  name: string
  type: FieldType
  defaultValue: string
  displayName: string
  description: string
  onProfile: boolean
}

// Verbatim from the live tooltip (docs/rebuild/new-contact/AUDIT.md › Journey toggle), its odd third paragraph included.
export const JOURNEY_TOOLTIP = [
  "This option only applies to the condition when you are adding contacts to the list that is defined in the 'New Subscription' trigger of a journey.",
  "If checked, the contacts that are added to the list will enter the journeys as usual. If unchecked, these contacts will not enter the journeys where the list is defined in the 'New Subscription' trigger.",
  'NOTE:This option does not apply to any other journey trigger. added to the list will enter those journeys depending upon the journey triggers as they are defined.',
]
