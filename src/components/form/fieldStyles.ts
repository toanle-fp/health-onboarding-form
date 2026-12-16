import clsx from 'clsx'

export const labelClass = 'block text-sm font-medium text-ink'
export const hintClass = 'mt-1 text-sm text-muted'

export function inputClass(hasError: boolean): string {
  return clsx(
    'mt-1 block w-full rounded-lg border bg-white px-3 py-2 text-base text-ink shadow-sm',
    'focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:outline-none',
    hasError
      ? 'border-danger focus-visible:ring-danger'
      : 'border-slate-300 focus-visible:border-brand focus-visible:ring-brand',
  )
}

/** Space-separated ids for aria-describedby, or undefined when there are none. */
export function describedBy(...ids: Array<string | false | undefined>): string | undefined {
  const present = ids.filter(Boolean)
  return present.length > 0 ? present.join(' ') : undefined
}
