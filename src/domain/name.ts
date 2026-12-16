// Starts with a letter in any script; then letters, combining accents, spaces,
// apostrophes (straight or curly), hyphens and full stops. Rejects digits and other symbols.
const PERSON_NAME = /^\p{L}[\p{L}\p{M} '’.-]*$/u

export function isValidPersonName(input: string): boolean {
  return PERSON_NAME.test(input.trim())
}
