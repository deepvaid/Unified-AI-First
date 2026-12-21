import { people } from '../../../kit/seed'

// A year of spend as a fixed sample. The saved bar and the ranking use the same figures.
const spend = [42180, 33640, 19870, 9540, 8310, 7260, 6910, 6670, 6210, 5980, 5650, 5410, 5120, 4800, 4490, 4320, 4130, 3970, 3650, 3410]
export const customerSpend = people(spend.length, 3).map(({ name }, i) => ({ name, amount: spend[i]! }))
