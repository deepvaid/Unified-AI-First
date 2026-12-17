// Compose Your Message's fixed lists (docs/current-app/specs/sms-compose.md). The From number and the
// SMS contact lists are fictional; the tags and keyword actions are live's own words.

/** The account's one sending number (live lists one, in international format). */
export const FROM_NUMBERS: string[] = ['+15555550123']

/** Built from pieces so the braces read as text, not as a template interpolation. */
const tag = (name: string) => '{' + '{' + name + '}' + '}'

/** The Contact Tags popover's rows, in live's order. */
export const CONTACT_TAGS: string[] = [tag('contact.email'), tag('contact.first_name'), tag('contact.last_name'), tag('contact.uid')]

/** The Web Analytics note's three parameters. */
export const ANALYTICS_PARAMETERS: string[] = [
  'utm_source: maropost',
  `utm_medium: ${tag('campaign.type')}`,
  `utm_campaign: ${tag('campaign.name')}`,
]

/** "Action *" in Add New Mobile Keyword (the options as Settings › SMS Keywords captured them). */
export const KEYWORD_ACTIONS: string[] = ['Subscribe', 'Unsubscribe', 'Add To DNM', '-']

/** "Select SMS Contact Lists": fictional SMS lists. */
export const SMS_LISTS: string[] = ['SMS Subscribers', 'VIP Customers', 'Store Offers']
