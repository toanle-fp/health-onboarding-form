/** Strips spaces, brackets and dashes, and turns a leading +61 into 0. */
export function normalizeAuPhone(input: string): string {
  const digits = input.replace(/[\s()-]/g, '')
  return digits.startsWith('+61') ? `0${digits.slice(3)}` : digits
}

/** Australian landline (02, 03, 07, 08) or mobile (04) number with 10 digits. */
export function isValidAuPhone(input: string): boolean {
  return /^0[23478]\d{8}$/.test(normalizeAuPhone(input))
}

export function isSamePhone(a: string, b: string): boolean {
  return normalizeAuPhone(a) === normalizeAuPhone(b)
}
