// User Profile's sample data (docs/current-app/specs/profile.md): the signed-in sample user, the
// dates the three security records were made, the accounts the Default Account select offers (the
// same four the top bar's account switcher lists) and the Timezone select's list, one zone per row in
// live's format and ordered by UTC offset. Pure TS.
import { SAMPLE_USER, ago, liveDateTime } from '../../kit/seed'

export const PROFILE = {
  firstName: SAMPLE_USER.firstName,
  lastName: SAMPLE_USER.name.split(' ')[1] ?? '',
  email: SAMPLE_USER.email,
  /** 555-01xx: a number reserved for fiction. */
  phone: '+12025550142',
}

/** Basic authentication, then Two-factor authentication's two records. */
export const SECURITY = {
  password: liveDateTime(ago(490, 1180)),
  otp: liveDateTime(ago(490, 1181)),
  recoveryCodes: liveDateTime(ago(490, 1180)),
}

export const ACCOUNTS: string[] = [
  'MMC-MSC-MCC Scooter Village',
  'MRC QA 2026-Aug 001',
  'Old Code Cloud-UAT 1400',
  'Regular UID Cloud-UAT - 116000',
]

/** The "Time:" line under Default Account: the sample morning, in the chosen zone's abbreviation. */
export const TIME_NOW = '09:30 AM EDT'

// [offset, zone, country]: live writes the zone with spaces for underscores.
const ZONES: [string, string, string][] = [
  ['-11:00', 'Pacific/Midway', 'United States Minor Outlying Islands'],
  ['-11:00', 'Pacific/Niue', 'Niue'],
  ['-11:00', 'Pacific/Pago_Pago', 'American Samoa'],
  ['-10:00', 'Pacific/Honolulu', 'United States'],
  ['-10:00', 'Pacific/Rarotonga', 'Cook Islands'],
  ['-10:00', 'Pacific/Tahiti', 'French Polynesia'],
  ['-09:00', 'America/Adak', 'United States'],
  ['-08:00', 'America/Anchorage', 'United States'],
  ['-07:00', 'America/Los_Angeles', 'United States'],
  ['-07:00', 'America/Phoenix', 'United States'],
  ['-07:00', 'America/Tijuana', 'Mexico'],
  ['-07:00', 'America/Vancouver', 'Canada'],
  ['-06:00', 'America/Denver', 'United States'],
  ['-06:00', 'America/Edmonton', 'Canada'],
  ['-06:00', 'America/Mexico_City', 'Mexico'],
  ['-06:00', 'America/Costa_Rica', 'Costa Rica'],
  ['-05:00', 'America/Bogota', 'Colombia'],
  ['-05:00', 'America/Chicago', 'United States'],
  ['-05:00', 'America/Lima', 'Peru'],
  ['-05:00', 'America/Winnipeg', 'Canada'],
  ['-04:00', 'America/Caracas', 'Venezuela'],
  ['-04:00', 'America/Havana', 'Cuba'],
  ['-04:00', 'America/New_York', 'United States'],
  ['-04:00', 'America/Santiago', 'Chile'],
  ['-04:00', 'America/Toronto', 'Canada'],
  ['-03:00', 'America/Argentina/Buenos_Aires', 'Argentina'],
  ['-03:00', 'America/Halifax', 'Canada'],
  ['-03:00', 'America/Montevideo', 'Uruguay'],
  ['-03:00', 'America/Sao_Paulo', 'Brazil'],
  ['-02:30', 'America/St_Johns', 'Canada'],
  ['-02:00', 'America/Noronha', 'Brazil'],
  ['-02:00', 'Atlantic/South_Georgia', 'South Georgia and the South Sandwich Islands'],
  ['-01:00', 'America/Nuuk', 'Greenland'],
  ['-01:00', 'Atlantic/Cape_Verde', 'Cabo Verde'],
  ['+00:00', 'Africa/Abidjan', "Côte d'Ivoire"],
  ['+00:00', 'Africa/Accra', 'Ghana'],
  ['+00:00', 'Africa/Dakar', 'Senegal'],
  ['+00:00', 'Atlantic/Azores', 'Portugal'],
  ['+00:00', 'Atlantic/Reykjavik', 'Iceland'],
  ['+01:00', 'Africa/Algiers', 'Algeria'],
  ['+01:00', 'Africa/Casablanca', 'Morocco'],
  ['+01:00', 'Africa/Lagos', 'Nigeria'],
  ['+01:00', 'Europe/Dublin', 'Ireland'],
  ['+01:00', 'Europe/Lisbon', 'Portugal'],
  ['+01:00', 'Europe/London', 'United Kingdom'],
  ['+02:00', 'Africa/Johannesburg', 'South Africa'],
  ['+02:00', 'Europe/Amsterdam', 'Netherlands'],
  ['+02:00', 'Europe/Berlin', 'Germany'],
  ['+02:00', 'Europe/Madrid', 'Spain'],
  ['+02:00', 'Europe/Paris', 'France'],
  ['+02:00', 'Europe/Rome', 'Italy'],
  ['+02:00', 'Europe/Stockholm', 'Sweden'],
  ['+03:00', 'Africa/Cairo', 'Egypt'],
  ['+03:00', 'Africa/Nairobi', 'Kenya'],
  ['+03:00', 'Asia/Baghdad', 'Iraq'],
  ['+03:00', 'Asia/Riyadh', 'Saudi Arabia'],
  ['+03:00', 'Europe/Athens', 'Greece'],
  ['+03:00', 'Europe/Helsinki', 'Finland'],
  ['+03:00', 'Europe/Istanbul', 'Turkey'],
  ['+03:00', 'Europe/Kyiv', 'Ukraine'],
  ['+03:00', 'Europe/Moscow', 'Russia'],
  ['+03:30', 'Asia/Tehran', 'Iran'],
  ['+04:00', 'Asia/Baku', 'Azerbaijan'],
  ['+04:00', 'Asia/Dubai', 'United Arab Emirates'],
  ['+04:30', 'Asia/Kabul', 'Afghanistan'],
  ['+05:00', 'Asia/Almaty', 'Kazakhstan'],
  ['+05:00', 'Asia/Karachi', 'Pakistan'],
  ['+05:00', 'Asia/Tashkent', 'Uzbekistan'],
  ['+05:00', 'Asia/Yekaterinburg', 'Russia'],
  ['+05:30', 'Asia/Colombo', 'Sri Lanka'],
  ['+05:30', 'Asia/Kolkata', 'India'],
  ['+05:45', 'Asia/Kathmandu', 'Nepal'],
  ['+06:00', 'Asia/Dhaka', 'Bangladesh'],
  ['+06:00', 'Asia/Omsk', 'Russia'],
  ['+06:30', 'Asia/Yangon', 'Myanmar'],
  ['+07:00', 'Asia/Vientiane', 'Laos'],
  ['+07:00', 'Asia/Hovd', 'Mongolia'],
  ['+07:00', 'Asia/Barnaul', 'Russia'],
  ['+07:00', 'Asia/Krasnoyarsk', 'Russia'],
  ['+07:00', 'Asia/Novokuznetsk', 'Russia'],
  ['+07:00', 'Asia/Novosibirsk', 'Russia'],
  ['+07:00', 'Asia/Tomsk', 'Russia'],
  ['+07:00', 'Asia/Bangkok', 'Thailand'],
  ['+07:00', 'Asia/Ho_Chi_Minh', 'Vietnam'],
  ['+07:00', 'Asia/Jakarta', 'Indonesia'],
  ['+08:00', 'Asia/Hong_Kong', 'Hong Kong'],
  ['+08:00', 'Asia/Irkutsk', 'Russia'],
  ['+08:00', 'Asia/Kuala_Lumpur', 'Malaysia'],
  ['+08:00', 'Asia/Manila', 'Philippines'],
  ['+08:00', 'Asia/Shanghai', 'China'],
  ['+08:00', 'Asia/Singapore', 'Singapore'],
  ['+08:00', 'Asia/Taipei', 'Taiwan'],
  ['+08:00', 'Australia/Perth', 'Australia'],
  ['+09:00', 'Asia/Seoul', 'South Korea'],
  ['+09:00', 'Asia/Tokyo', 'Japan'],
  ['+09:00', 'Asia/Yakutsk', 'Russia'],
  ['+09:30', 'Australia/Adelaide', 'Australia'],
  ['+09:30', 'Australia/Darwin', 'Australia'],
  ['+10:00', 'Asia/Vladivostok', 'Russia'],
  ['+10:00', 'Australia/Brisbane', 'Australia'],
  ['+10:00', 'Australia/Melbourne', 'Australia'],
  ['+10:00', 'Australia/Sydney', 'Australia'],
  ['+10:00', 'Pacific/Guam', 'Guam'],
  ['+10:00', 'Pacific/Port_Moresby', 'Papua New Guinea'],
  ['+11:00', 'Asia/Magadan', 'Russia'],
  ['+11:00', 'Pacific/Guadalcanal', 'Solomon Islands'],
  ['+11:00', 'Pacific/Noumea', 'New Caledonia'],
  ['+12:00', 'Asia/Kamchatka', 'Russia'],
  ['+12:00', 'Pacific/Auckland', 'New Zealand'],
  ['+12:00', 'Pacific/Fiji', 'Fiji'],
  ['+13:00', 'Pacific/Apia', 'Samoa'],
  ['+13:00', 'Pacific/Tongatapu', 'Tonga'],
  ['+14:00', 'Pacific/Kiritimati', 'Kiribati'],
]

export const TIMEZONES: string[] = ZONES.map(([offset, zone, country]) => `(UTC ${offset}) - ${zone.replace(/_/g, ' ')} - ${country}`)

export const DEFAULT_TIMEZONE = TIMEZONES.find((label) => label.includes('America/New York'))!

export interface PreferenceSwitch {
  key: string
  title: string
  description: string
}

export interface PreferenceGroup {
  title: string
  description: string
  switches: PreferenceSwitch[]
}

/** Notification, Subscription and Maropost Labs: each a heading, its helper line and its switches. */
export const SWITCH_GROUPS: PreferenceGroup[] = [
  {
    title: 'Notification Preferences',
    description: 'Choose what and where you want to be notified about when various events occur.',
    switches: [
      { key: 'inApp', title: 'In-app Notifications', description: 'Receive notification alerts about your ongoing tasks in the application.' },
    ],
  },
  {
    title: 'Subscription Preferences',
    description: 'Sign up to receive emails about various updates to our platform.',
    switches: [
      {
        key: 'newsletters',
        title: 'Product Newsletters',
        description:
          'Monthly newsletters providing a preview of what features are being released in the upcoming month, updates on Maropost news and marketing trends, as well as invitations to upcoming events such as webinars.',
      },
      { key: 'status', title: 'Status Updates', description: 'Receive notifications to learn about the technical details and impact of planned or unplanned service outages.' },
      { key: 'releaseNotes', title: 'Release Notes', description: 'Get monthly emails on what has been released this month.' },
    ],
  },
  {
    title: 'Maropost Labs',
    description: 'Participate in product research to share your thoughts and opinions to help shape the future of our product.',
    switches: [
      {
        key: 'researchPanel',
        title: 'Research Panel',
        description:
          'As a research panel member, you will receive the user participation emails (including surveys, feedback sessions, user testing, and so on) for new product initiatives and updates.',
      },
      {
        key: 'pac',
        title: 'Product Advisory Council (PAC)',
        description:
          'As a PAC member, you will have the opportunity to be involved in PAC meetings where you can get updates and provide feedback on the latest improvements and product initiatives.',
      },
    ],
  },
]
