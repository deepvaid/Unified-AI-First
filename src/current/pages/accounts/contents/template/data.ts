// Email Content's template categories (card headers in live's order, options as written) and the library's cards.
export const GROUPS: { title: string; options: string[] }[] = [
  {
    title: 'Industry',
    options: [
      'Automotive', 'Beauty & Personal Care', 'Culture', 'E-Commerce', 'Education', 'Computer Internet', 'Electronics',
      'Fashion', 'Food And Beverage', 'Health And Wellness', 'Home Garden', 'Luxury', 'Marketing & Design',
      'Media & Entertainment', 'News, Blog & Magazines', 'Non Profit', 'Others', 'Pets And Animal Care', 'Photography',
      'Publishing', 'Manufacturing', 'Small Business', 'Sports', 'Travel', 'Transportation Storage',
    ],
  },
  {
    title: 'Automated',
    options: ['Abandoned Cart', 'Activation', 'Confirmation', 'Notification', 'Discovery', 'Thank You', 'Transactional', 'Welcome'],
  },
  {
    title: 'Seasonal',
    options: [
      'April Fool’s Day', 'Back To School', 'Black Friday', 'Christmas', 'Cyber Monday', 'Earth Day', 'Easter', 'Fall',
      'Fashion Week', 'Father’s Day', 'Global Observances & Celebrations', 'Holiday', 'Labor Day', 'Mother’s Day',
      'New Year', 'Seasonal Promotion', 'Spring', 'St. Patrick’s Day', 'Valentine’s Day', 'Winter',
    ],
  },
  {
    title: 'Usage',
    options: [
      'Animated', 'Business Services', 'Dark Mode', 'Delivery', 'Events', 'Instagram Bio', 'Mystery', 'Newsletter',
      'Product Launch', 'Product Promotion', 'Re-Engagement', 'Service Promotion', 'Survey', 'Teaser', 'Tutorial',
    ],
  },
]

// Live's cards carry no caption; these names stand in for the pictures.
export const TEMPLATES: string[] = [
  'Abandoned cart reminder', 'Forgot something?', 'Nothing is on sale', 'Back to school', "Father's Day offer",
  'Summer fashion edit', 'Welcome and thank you', 'Product launch teaser', 'Black Friday countdown',
  'Order confirmation', 'Event invitation', 'Re-engagement survey',
]

export const TYPE_OPTIONS: string[] = ['All', 'Drag & Drop', 'WYSIWYG', 'Drag & Drop (Legacy)']

export const MY_HEADERS = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Created By', key: 'createdBy', sortable: false },
  { title: 'Editor Type', key: 'editorType', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false },
]
