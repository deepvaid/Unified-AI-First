// Sample registers for Retail › Registers: fictional, deterministic.
import { ago } from '../../../../kit/seed'

export interface RegisterRow {
  id: number
  name: string
  location: string
  added: number
  status: 'Enabled' | 'Disabled'
}

const SPEC: [string, string, number, 'Enabled' | 'Disabled'][] = [
  ['Front Counter', 'Harbour Street Store', 130, 'Enabled'],
  ['Front Counter', 'Marlow Square Store', 124, 'Enabled'],
  ['Register 01', 'Harbour Street Store', 131, 'Enabled'],
  ['Register 2', 'Harbour Street Store', 48, 'Enabled'],
  ['Register 3', 'Elm Court Outlet', 48, 'Enabled'],
  ['Register 5', 'Harbour Street Store', 48, 'Disabled'],
  ['Register 6', 'None', 48, 'Enabled'],
  ['Register 7', 'Elm Court Outlet', 47, 'Enabled'],
  ['Register 8', 'Northgate Pop-up', 47, 'Disabled'],
  ['Register 9', 'Elm Court Outlet', 46, 'Enabled'],
]

export const registerRows: RegisterRow[] = SPEC.map(([name, location, days, status], i) => ({
  id: 500 + i,
  name,
  location,
  added: ago(days, i * 37).getTime(),
  status,
}))

export const LOCATION_NAMES: string[] = ['Harbour Street Store', 'Marlow Square Store', 'Elm Court Outlet', 'Northgate Pop-up']
