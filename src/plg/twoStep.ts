/** Two-step sign-in as the prototype shows it: nothing is enrolled, and any six digits confirm. Pure. */

/** The key an authenticator app takes when its camera cannot read the QR code. */
export const SETUP_KEY = 'MRPT-4K7Q-9ZX2-HB6N'

/** Eight codes that each sign someone in once without their phone. No letters or digits that read alike. */
export function makeRecoveryCodes(): string[] {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
  const chunk = () => Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')
  return Array.from({ length: 8 }, () => `${chunk()}-${chunk()}`)
}

/** The file the codes are saved as. */
export const recoveryCodesText = (account: string, codes: readonly string[]): string =>
  `Maropost recovery codes for ${account}\nEach code works once. Keep them somewhere safe.\n\n${codes.join('\n')}\n`
