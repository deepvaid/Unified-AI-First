// Import Logs rows: 88 fictional import jobs, newest first. Statuses follow live (Pending / Completed /
// Partial); only a Partial row has an error report.
import { ago } from '../../../../kit/seed'

export interface ImportLogRow {
  id: number
  file: string
  status: 'Pending' | 'Completed' | 'Partial'
  totalJobs: number
  completedJobs: number
  created: number
  hasReport: boolean
}

const FILES = ['scooter-catalogue', 'helmets-winter', 'accessories-update', 'price-refresh', 'stock-levels', 'spare-parts', 'batteries', 'new-arrivals']
const hash = (n: number) => ((n * 2654435761) >>> 0).toString(36).slice(0, 8)

export const importLogRows: ImportLogRow[] = Array.from({ length: 88 }, (_, i) => {
  const id = 88 - i
  const status = i % 9 === 4 ? 'Partial' : i % 5 === 0 || i > 70 ? 'Pending' : 'Completed'
  const total = status === 'Pending' ? 0 : 2
  return {
    id,
    file: `${FILES[i % FILES.length]}-csv_${hash(id)}`,
    status,
    totalJobs: total,
    completedJobs: total,
    created: ago(2 + i * 3, i * 17 % 600).getTime(),
    hasReport: status === 'Partial',
  }
})
