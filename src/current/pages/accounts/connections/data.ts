// The API reference's fixed text: the left list, the Reports endpoints and a sample payload (fake values).
export const API_SECTIONS: string[] = [
  'Reports', 'Contents', 'Content Templates', 'Content Image', 'AB Test Campaigns', 'Campaigns', 'Contacts',
  'Tags', 'Custom Fields', 'Lists', 'Secure Lists', 'Do Not Mail List', 'Brands Do Not Mail List',
  'SMS Do Not Message List', 'Product/Revenue', 'Journeys', 'Relational Tables', 'SMS Campaigns',
  'Transactional', 'Transactional SMTP', 'Push Notifications',
]

export const INFUSIONSOFT_FEATURES: string[] = [
  'Contact Import', 'Product Contact Import', 'Products & Revenue', 'Form Contact Import',
  'Contact Tag Import', 'Contact Custom Field', 'Add To DNM List', 'DNM to Infusionsoft',
]

export const CONTACT_IMPORT_STEPS: string[] = [
  'Kindly click on "Add settings". Select the first option "Contacts import"',
  'Give a name in the first field. Then enter the API URL ex: https://sbc.infusionsoft.com',
  'The third option is API key. You need to get this key from your infusionsoft account. I will walk you with the steps on how to get it.',
  'Please enter the API key and then click on save. Now you will see a "Post URL". Kindly copy this url.',
  'Then go to your infusionsoft account. Click on "Contacts" option under CRM menu >> Click on "Add a Contact" button.',
  'There you will see the option "Import Contacts" >> select all or select the contacts which you want to import into the Maropost List and then click on "Actions".',
  'Then click on "Apply action set" and scroll down to select "send an HTTP post to another server".',
  'Paste the URL which you copied from Maropost and then click on "Process action".',
  'Verify that the imported contacts get successfully flows in Maropost contact list.',
]

export const SAMPLE_PAYLOAD = `{
  "report": {
    "report_type": "growth_attrition",
    "name": "Sample GrowthAttrition Report",
    "from": "2026-11-01",
    "upto": "2026-11-30",
    "selected_fields": [
      "dnm_total",
      "dnm_per_list",
      "user_attrition_total",
      "user_attrition_per_list",
      "subscribed_user_growth_total",
      "subscribed_user_growth_per_list",
      "unsubscribed_user_growth_total",
      "unsubscribed_user_growth_per_list"
    ],
    "criteria": {
      "include_future_lists": false
    },
    "email_file_type": 1,
    "send_to_email": [
      "person@example.com"
    ],
    "send_to_subject": "Growth Attrition Report",
    "send_to_comments": "Growth and Attrition Report",
    "email_option": true,
    "schedule_type": 1,
    "time_format": 1,
    "run_at_option": 4,
    "day_wise": false,
    "runtime": "2026-11-30 11:59 PM"
  }
}`
