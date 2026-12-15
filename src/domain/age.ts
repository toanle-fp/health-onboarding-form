export const MIN_MEMBER_AGE = 16
export const MAX_MEMBER_AGE = 120

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * Whole years between a `YYYY-MM-DD` date of birth and `today`, in local time.
 * Returns null when the input is not a real calendar date.
 * The date is split by hand because `new Date('YYYY-MM-DD')` parses as UTC,
 * which shifts the day for users west of Greenwich.
 */
export function getAge(dateOfBirth: string, today: Date): number | null {
  const match = ISO_DATE.exec(dateOfBirth)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const birth = new Date(year, month - 1, day)
  const isRealDate =
    birth.getFullYear() === year && birth.getMonth() === month - 1 && birth.getDate() === day
  if (!isRealDate) return null

  let age = today.getFullYear() - year
  const birthdayPassed =
    today.getMonth() > month - 1 || (today.getMonth() === month - 1 && today.getDate() >= day)
  if (!birthdayPassed) age -= 1
  return age
}

/** Local calendar date as YYYY-MM-DD (the value format of <input type="date">). */
export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

const LONG_DATE = new Intl.DateTimeFormat('en-AU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/** `1996-05-20` → `20 May 1996`. Returns the input unchanged when it is not a YYYY-MM-DD date. */
export function formatIsoDate(isoDate: string): string {
  const match = ISO_DATE.exec(isoDate)
  if (!match) return isoDate
  return LONG_DATE.format(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
}
