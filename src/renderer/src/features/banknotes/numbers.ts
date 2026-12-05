/**
 * Parses a number typed the French way or the English way:
 * "10 000", "0,5", "0.5", "1 234,75". Returns null for an empty string and NaN when invalid.
 */
export function parseDecimal(raw: string): number | null {
  const compact = raw.replace(/[\s\u00a0\u202f]/g, '')
  if (compact === '') return null
  if (!/^[+-]?\d+([.,]\d+)?$/.test(compact)) return Number.NaN
  return Number(compact.replace(',', '.'))
}

/** Integer variant of parseDecimal: null when empty, NaN when invalid or not an integer. */
export function parseInteger(raw: string): number | null {
  const value = parseDecimal(raw)
  if (value === null) return null
  return Number.isInteger(value) ? value : Number.NaN
}

/** Inverse of parseDecimal for pre-filling inputs: 0.5 → "0,5" (no thousands separator). */
export function decimalToInput(value: number | null): string {
  return value === null ? '' : String(value).replace('.', ',')
}
