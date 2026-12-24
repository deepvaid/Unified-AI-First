// What Scooter Village sells: 40 products, in the order the product ids run (1000 + index).
//
// The shop used to list Nike, Dyson and Samsung products, each filed under whichever of six
// categories its index landed on. These are a scooter shop's own range under made-up brand names
// (Boltline scooters, Northlane e-bikes, Halocap helmets, Brightbeam lights, Gripwell parts and the
// shop's own Village accessories), filed where they belong, at prices such a shop charges.
//
// Pure: no imports, so node:test can load it (tests/business/).

export const CATEGORIES = ['Electric Scooters', 'E-Bikes', 'Helmets', 'Safety & Lights', 'Parts & Service', 'Accessories'] as const
export type Category = (typeof CATEGORIES)[number]

export interface CatalogueProduct {
  name: string
  category: Category
  vendor: string
  /** The price in dollars. */
  price: number
  /**
   * How often it is bought, against the others of its kind: an order draws its lines by these weights.
   * 0 for a product that cannot be bought yet.
   */
  demand: number
  /**
   * What the shop pays for one, in dollars: about 70% of the price of a scooter or an e-bike, about half
   * the price of gear, less for a service. Seven products have no cost price on file (a real catalogue
   * rarely has them all), so the Profit report's cost of goods is part estimate (src/profit/).
   */
  cost?: number
}

const product = (name: string, category: Category, vendor: string, price: number, demand: number, cost?: number): CatalogueProduct =>
  cost === undefined ? { name, category, vendor, price, demand } : { name, category, vendor, price, demand, cost }

/**
 * Index 0 is the store's one draft product and indexes 1 and 2 are out of stock (the store has always
 * seeded them that way), so the range's best sellers start at index 3.
 */
export const CATALOGUE: readonly CatalogueProduct[] = [
  product('Boltline Apex Pro Electric Scooter', 'Electric Scooters', 'Boltline', 1499, 0, 1049),
  product('Boltline Trail 500 Off-Road Scooter', 'Electric Scooters', 'Boltline', 1199, 1, 839),
  product('Northlane Cargo Long-Tail E-Bike', 'E-Bikes', 'Northlane', 2399, 1, 1679),
  product('Boltline Glide 350 Electric Scooter', 'Electric Scooters', 'Boltline', 449, 30, 314),
  product('Boltline Commuter Max Electric Scooter', 'Electric Scooters', 'Boltline', 699, 26, 489),
  product('Boltline City Lite Folding Scooter', 'Electric Scooters', 'Boltline', 349, 22, 244),
  product('Boltline Junior 150 Kids Scooter', 'Electric Scooters', 'Boltline', 229, 10, 160),
  product('Northlane Metro Step-Through E-Bike', 'E-Bikes', 'Northlane', 1499, 9, 1049),
  product('Northlane Ridge Hardtail E-Bike', 'E-Bikes', 'Northlane', 1899, 6, 1329),
  product('Northlane Fold 20 Folding E-Bike', 'E-Bikes', 'Northlane', 1299, 8),
  product('Halocap Urban Helmet - Matte Black', 'Helmets', 'Halocap', 64.99, 90, 33.8),
  product('Halocap Urban Helmet - Sand', 'Helmets', 'Halocap', 64.99, 55, 33.8),
  product('Halocap Light-Up Commuter Helmet', 'Helmets', 'Halocap', 89.99, 60),
  product('Halocap Kids Helmet - Sky Blue', 'Helmets', 'Halocap', 39.99, 35, 20.8),
  product('Halocap Full-Face Trail Helmet', 'Helmets', 'Halocap', 129.99, 18, 67.6),
  product('Brightbeam 800 Front Light', 'Safety & Lights', 'Brightbeam', 44.99, 70, 23.4),
  product('Brightbeam Rear Light with Brake Sensor', 'Safety & Lights', 'Brightbeam', 29.99, 75, 15.6),
  product('Brightbeam Front and Rear Light Set', 'Safety & Lights', 'Brightbeam', 59.99, 65),
  product('Brightbeam Reflective Commuter Vest', 'Safety & Lights', 'Brightbeam', 24.99, 40, 13),
  product('Gripwell Knee and Elbow Pad Set', 'Safety & Lights', 'Gripwell', 34.99, 45, 18.2),
  product('Gripwell Wrist Guards', 'Safety & Lights', 'Gripwell', 27.99, 30, 14.6),
  product('Village Brass Handlebar Bell', 'Accessories', 'Scooter Village', 14.99, 50, 7.8),
  product('Gripwell 10-inch Pneumatic Tyre', 'Parts & Service', 'Gripwell', 32.99, 60, 17.2),
  product('Gripwell 10-inch Inner Tube (2-pack)', 'Parts & Service', 'Gripwell', 16.99, 55, 8.8),
  product('Gripwell Brake Pad Set', 'Parts & Service', 'Gripwell', 19.99, 50, 10.4),
  product('Boltline 42V Fast Charger', 'Parts & Service', 'Boltline', 59.99, 40, 31.2),
  product('Boltline Spare Battery 36V 10Ah', 'Parts & Service', 'Boltline', 249, 14),
  product('Village Tune-Up and Safety Check', 'Parts & Service', 'Scooter Village', 49, 25, 14.7),
  product('Village Puncture Repair', 'Parts & Service', 'Scooter Village', 25, 20, 7.5),
  product('Village Heavy-Duty Folding Lock', 'Accessories', 'Scooter Village', 54.99, 65),
  product('Village Cable Lock', 'Accessories', 'Scooter Village', 22.99, 45, 12),
  product('Village Quick-Release Phone Mount', 'Accessories', 'Scooter Village', 26.99, 80, 14),
  product('Village Handlebar Bag', 'Accessories', 'Scooter Village', 34.99, 40, 18.2),
  product('Village Scooter Carry Strap', 'Accessories', 'Scooter Village', 18.99, 35, 9.9),
  product('Village Rain Cover', 'Accessories', 'Scooter Village', 29.99, 28, 15.6),
  product('Village Waterproof Pannier', 'Accessories', 'Scooter Village', 69.99, 22),
  product('Village Mini Floor Pump', 'Accessories', 'Scooter Village', 24.99, 48, 13),
  product('Village Tyre Sealant 250ml', 'Parts & Service', 'Scooter Village', 13.99, 38, 7.3),
  product('Village Riding Gloves', 'Accessories', 'Scooter Village', 28.99, 42),
  product('Scooter Village Gift Card $50', 'Accessories', 'Scooter Village', 50, 15, 50),
]

/** The brands on the shelves, in the order they first appear. */
export const BRANDS: readonly string[] = Array.from(new Set(CATALOGUE.map((item) => item.vendor)))

/** A scooter or an e-bike: the one large item an order can hold. */
export const isVehicle = (item: CatalogueProduct): boolean => item.category === 'Electric Scooters' || item.category === 'E-Bikes'

/** The catalogue indexes of the vehicles, and of everything else, that can be bought. */
export const VEHICLE_INDEXES: readonly number[] = CATALOGUE.flatMap((item, index) => (isVehicle(item) && item.demand > 0 ? [index] : []))
export const GEAR_INDEXES: readonly number[] = CATALOGUE.flatMap((item, index) => (!isVehicle(item) && item.demand > 0 ? [index] : []))

/** Something that goes in a box: not a service done in the shop, nor a gift card, which is emailed. */
export const isSent = (item: CatalogueProduct): boolean => !/Tune-Up|Repair|Gift Card/.test(item.name)
