/** French collation used for every user-visible sort (case and accent insensitive). */
export const frenchCollator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true })

/** Case-insensitive but accent-sensitive comparison used to detect duplicate names. */
const duplicateCollator = new Intl.Collator('fr', { sensitivity: 'accent' })

export function sameName(a: string, b: string): boolean {
  return duplicateCollator.compare(a, b) === 0
}

/** Trims a string; empty (or missing) values become null. */
export function trimToNull(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

/** Escapes LIKE wildcards (use with `ESCAPE '\'`). */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`)
}
