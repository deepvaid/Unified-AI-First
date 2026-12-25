/** Whether shortcuts are held with ⌘ (a Mac, an iPhone, an iPad) or with Ctrl. */
export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/** "⌘K" on a Mac, "Ctrl K" elsewhere. */
export const commandKey = (letter: string): string => `${isMac ? '⌘' : 'Ctrl '}${letter}`
