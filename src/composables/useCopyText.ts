import { useToast } from './useToast'

/** Copies a text and says so, or says that the browser refused: it can, without a click or a secure page. */
export function useCopyText() {
  const toast = useToast()
  return async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(done)
    } catch {
      toast.warning('Your browser did not allow copying. Select the text and copy it yourself.')
    }
  }
}
