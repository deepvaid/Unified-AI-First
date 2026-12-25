import { defineStore } from 'pinia'
import { ref } from 'vue'
import { keepOwnRows } from '@/stores/ownRows'

export interface ProductImport {
  id: number
  fileReference: string
  status: 'Completed' | 'Partial' | 'Failed'
  totalJobs: number
  completedJobs: number
  createdAt: string
  /** The rows left out and why, for the error report. */
  problems: { row: number; problem: string }[]
}

/** The product import runs, newest first (Products › Import logs). */
export const useProductImportsStore = defineStore('productImports', () => {
  const runs = ref<ProductImport[]>([
    { id: 3, fileReference: 'catalog_refresh_furniture.csv', status: 'Completed', totalJobs: 4, completedJobs: 4, createdAt: 'Aug 12, 2026 at 09:14 AM', problems: [] },
    { id: 2, fileReference: 'product_sample1.csv', status: 'Completed', totalJobs: 2, completedJobs: 2, createdAt: 'May 18, 2026 at 04:43 AM', problems: [] },
    { id: 1, fileReference: 'product_export_2026-05-07.csv', status: 'Partial', totalJobs: 2, completedJobs: 1, createdAt: 'May 07, 2026 at 06:29 AM', problems: [{ row: 14, problem: 'No price' }, { row: 27, problem: 'SKU is in the file twice' }] },
  ])

  function addRun(fileReference: string, problems: ProductImport['problems']) {
    const now = new Date()
    const day = now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
    const time = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    runs.value.unshift({ id: (runs.value[0]?.id ?? 0) + 1, fileReference, status: problems.length ? 'Partial' : 'Completed', totalJobs: 1, completedJobs: 1, createdAt: `${day} at ${time}`, problems })
  }

  keepOwnRows('product-imports', { runs })

  return { runs, addRun }
})
