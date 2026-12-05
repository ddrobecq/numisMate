import type { Banknote, BanknoteInput } from '@shared/api'
import type { Condition } from '@shared/condition'
import { decimalToInput, parseDecimal, parseInteger } from './numbers'

/** Raw values of the banknote form (numbers kept as typed). */
export interface BanknoteFormState {
  countryId: number | null
  currencyId: number | null
  faceValue: string
  issueYear: string
  widthMm: string
  lengthMm: string
  condition: Condition | null
  frontDescription: string
  backDescription: string
  watermarkDescription: string
  notes: string
}

export type BanknoteFormField = keyof BanknoteFormState
export type BanknoteFormErrors = Partial<Record<BanknoteFormField, string>>

export const EMPTY_FORM: BanknoteFormState = {
  countryId: null,
  currencyId: null,
  faceValue: '',
  issueYear: '',
  widthMm: '',
  lengthMm: '',
  condition: null,
  frontDescription: '',
  backDescription: '',
  watermarkDescription: '',
  notes: ''
}

/** Same bounds as the main process validation. */
export const MIN_YEAR = 1600
export const MAX_DIMENSION_MM = 500

export function maxYear(now: Date = new Date()): number {
  return now.getFullYear() + 1
}

export function formFromBanknote(banknote: Banknote): BanknoteFormState {
  return {
    countryId: banknote.countryId,
    currencyId: banknote.currencyId,
    faceValue: decimalToInput(banknote.faceValue),
    issueYear: banknote.issueYear === null ? '' : String(banknote.issueYear),
    widthMm: decimalToInput(banknote.widthMm),
    lengthMm: decimalToInput(banknote.lengthMm),
    condition: banknote.condition,
    frontDescription: banknote.frontDescription ?? '',
    backDescription: banknote.backDescription ?? '',
    watermarkDescription: banknote.watermarkDescription ?? '',
    notes: banknote.notes ?? ''
  }
}

function validateDimension(raw: string): string | undefined {
  const value = parseDecimal(raw)
  if (value === null) return undefined
  if (Number.isNaN(value)) return 'Nombre invalide'
  if (value <= 0 || value > MAX_DIMENSION_MM) return `Entre 0 et ${MAX_DIMENSION_MM} mm`
  return undefined
}

/** Returns one French message per invalid field; an empty object means the form is valid. */
export function validateForm(state: BanknoteFormState, now: Date = new Date()): BanknoteFormErrors {
  const errors: BanknoteFormErrors = {}
  if (state.countryId === null) errors.countryId = 'Le pays est obligatoire'
  if (state.currencyId === null) errors.currencyId = 'La monnaie est obligatoire'

  const faceValue = parseDecimal(state.faceValue)
  if (faceValue === null) errors.faceValue = 'La valeur faciale est obligatoire'
  else if (Number.isNaN(faceValue)) errors.faceValue = 'Nombre invalide (ex. 0,5 ou 10000)'
  else if (faceValue <= 0) errors.faceValue = 'La valeur faciale doit être supérieure à 0'

  const year = parseInteger(state.issueYear)
  if (year !== null && (Number.isNaN(year) || year < MIN_YEAR || year > maxYear(now))) {
    errors.issueYear = `Année entre ${MIN_YEAR} et ${maxYear(now)}`
  }

  const width = validateDimension(state.widthMm)
  if (width) errors.widthMm = width
  const length = validateDimension(state.lengthMm)
  if (length) errors.lengthMm = length
  return errors
}

export function hasErrors(errors: BanknoteFormErrors): boolean {
  return Object.values(errors).some((message) => message !== undefined)
}

function textOrNull(raw: string): string | null {
  const trimmed = raw.trim()
  return trimmed === '' ? null : trimmed
}

/**
 * Converts a form state to the API input. Call validateForm first:
 * throws when required fields are missing.
 */
export function formToInput(state: BanknoteFormState): BanknoteInput {
  const faceValue = parseDecimal(state.faceValue)
  if (state.countryId === null || state.currencyId === null || faceValue === null || Number.isNaN(faceValue)) {
    throw new Error('formToInput called on an invalid form')
  }
  const optionalNumber = (value: number | null) => (value === null || Number.isNaN(value) ? null : value)
  return {
    countryId: state.countryId,
    currencyId: state.currencyId,
    faceValue,
    issueYear: optionalNumber(parseInteger(state.issueYear)),
    widthMm: optionalNumber(parseDecimal(state.widthMm)),
    lengthMm: optionalNumber(parseDecimal(state.lengthMm)),
    condition: state.condition,
    frontDescription: textOrNull(state.frontDescription),
    backDescription: textOrNull(state.backDescription),
    watermarkDescription: textOrNull(state.watermarkDescription),
    notes: textOrNull(state.notes)
  }
}
