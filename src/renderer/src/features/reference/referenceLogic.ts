/**
 * Pure helpers for the reference tables (countries, currencies): search, sort, form validation.
 * No React, no window.api: unit-tested in referenceLogic.test.ts.
 */

/** Common shape of Country and Currency. */
export interface ReferenceItem {
  id: number
  isoCode: string | null
  name: string
}

export interface ReferenceInput {
  isoCode: string | null
  name: string
}

export type SortField = 'name' | 'isoCode'
export type SortDirection = 'asc' | 'desc'

export const NAME_MAX_LENGTH = 100

const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true })

/** Lowercase, trimmed, without diacritics: « Côte d'Ivoire » → « cote d'ivoire ». */
export function normalizeForSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('fr')
    .trim()
}

/** Keeps the rows whose name or ISO code contains the query (accent and case insensitive). */
export function filterReferenceItems<T extends ReferenceItem>(items: readonly T[], query: string): T[] {
  const needle = normalizeForSearch(query)
  if (needle === '') return [...items]
  return items.filter(
    (item) =>
      normalizeForSearch(item.name).includes(needle) ||
      (item.isoCode !== null && normalizeForSearch(item.isoCode).includes(needle))
  )
}

/**
 * Sorts by name (French collation) or by ISO code. Rows without a code always come last,
 * whatever the direction; ties are broken by name.
 */
export function sortReferenceItems<T extends ReferenceItem>(
  items: readonly T[],
  field: SortField,
  direction: SortDirection
): T[] {
  const sign = direction === 'asc' ? 1 : -1
  return [...items].sort((a, b) => {
    if (field === 'isoCode') {
      if (a.isoCode === null || b.isoCode === null) {
        if (a.isoCode === b.isoCode) return collator.compare(a.name, b.name)
        return a.isoCode === null ? 1 : -1
      }
      const byCode = collator.compare(a.isoCode, b.isoCode)
      if (byCode !== 0) return sign * byCode
    }
    return sign * collator.compare(a.name, b.name)
  })
}

/** Uppercases and keeps only letters A-Z, truncated to the code length. Used while typing. */
export function sanitizeIsoCodeInput(value: string, length: number): string {
  return normalizeForSearch(value)
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, length)
}

export interface ReferenceFormValues {
  name: string
  isoCode: string
}

export interface ReferenceFormErrors {
  name?: string
  isoCode?: string
}

export interface ValidationOptions {
  /** Exact length of the ISO code: 2 for a country, 3 for a currency. */
  isoLength: number
  /** Rows already in the table, to detect duplicates on the client side. */
  existing?: readonly ReferenceItem[]
  /** Id of the row being edited, excluded from the duplicate check. */
  editedId?: number | null
}

/** Returns the French error message of each invalid field; an empty object means valid. */
export function validateReferenceForm(values: ReferenceFormValues, options: ValidationOptions): ReferenceFormErrors {
  const errors: ReferenceFormErrors = {}
  const others = (options.existing ?? []).filter((item) => item.id !== options.editedId)

  const name = values.name.trim()
  if (name === '') {
    errors.name = 'Le nom est obligatoire.'
  } else if (name.length > NAME_MAX_LENGTH) {
    errors.name = `Le nom ne doit pas dépasser ${NAME_MAX_LENGTH} caractères.`
  } else if (others.some((item) => normalizeForSearch(item.name) === normalizeForSearch(name))) {
    errors.name = 'Ce nom existe déjà.'
  }

  const isoCode = values.isoCode.trim()
  if (isoCode !== '') {
    if (!new RegExp(`^[A-Z]{${options.isoLength}}$`).test(isoCode)) {
      errors.isoCode = `Le code ISO doit comporter exactement ${options.isoLength} lettres majuscules.`
    } else if (others.some((item) => item.isoCode === isoCode)) {
      errors.isoCode = 'Ce code ISO est déjà utilisé.'
    }
  }

  return errors
}

export function hasErrors(errors: ReferenceFormErrors): boolean {
  return errors.name !== undefined || errors.isoCode !== undefined
}

/** Converts valid form values into the payload sent to the main process. */
export function toReferenceInput(values: ReferenceFormValues): ReferenceInput {
  const isoCode = values.isoCode.trim()
  return { name: values.name.trim(), isoCode: isoCode === '' ? null : isoCode }
}
