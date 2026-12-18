// Landing Pages' template categories (live shows the slugs as written) and the library's template cards.
export const GROUPS: { title: string; options: string[] }[] = [
  { title: 'Usage', options: ['Newsletter', 'Events', 'Product-Promotion', 'Service-Promotion', 'Dark-Mode-Optimized'] },
  {
    title: 'Industry',
    options: [
      'E-Commerce', 'Fashion', 'Beauty-Cosmetics', 'Manufacturing', 'Computer-Internet', 'Business-Services',
      'Music', 'Luxury', 'Home_garden', 'Financial-Money', 'Pets-And-Animal-Care', 'Small-Business',
    ],
  },
  {
    title: 'Seasonal',
    options: [
      'Fashion-Week', 'Christmas', 'Fathers-Day', 'Seasonal-Promotion', 'Spring', 'Labor-Day', 'Fall',
      'Cyber-Monday', 'Mothers-Day', 'Valentines-Day', 'Memorial-Day',
    ],
  },
]

// Live's cards carry no caption; these names stand in for the pictures.
export const TEMPLATES: string[] = [
  "Father's Day camera sale", "Valentine's jewellery", "Mother's Day skincare", 'Pet food offer',
  'Social media welcome', 'National garden month', 'Christmas gifts', 'Easter sale', 'Labor Day cars',
  'Memorial Day savings', 'Fall collection', 'Spring refresh',
]

export const MY_HEADERS = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false },
]
