// A settings form as the browser keeps it, per account. Pure: the storage is passed in, so node:test
// runs this (tests/visitor/accountForm.test.ts).

type FormStorage = Pick<Storage, 'getItem' | 'setItem'>

export const formKey = (form: string, accountId: string): string => `mp.settings.${form}.v1:${accountId}`

/** The saved form over its defaults. A field is taken only when it is still in the form and of the same type. */
export function readForm<T extends Record<string, string | boolean>>(storage: FormStorage | undefined, key: string, defaults: T): T {
  const form = { ...defaults }
  try {
    const saved = JSON.parse(storage?.getItem(key) ?? 'null') as Record<string, unknown> | null
    if (!saved || typeof saved !== 'object') return form
    for (const field of Object.keys(defaults) as (keyof T & string)[]) {
      if (typeof saved[field] === typeof defaults[field]) form[field] = saved[field] as T[typeof field]
    }
    return form
  } catch {
    return { ...defaults }
  }
}

/** Says whether it was kept: a browser can block storage or have none left. */
export function keepForm(storage: FormStorage | undefined, key: string, form: Record<string, string | boolean>): boolean {
  try {
    if (!storage) return false
    storage.setItem(key, JSON.stringify(form))
    return true
  } catch {
    return false
  }
}
