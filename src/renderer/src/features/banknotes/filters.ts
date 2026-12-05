import type { BanknoteFilter } from '@shared/api'
import type { Condition } from '@shared/condition'
import { parseInteger } from './numbers'

/** Raw state of the toolbar controls. */
export interface FilterState {
  countryId: number | null
  currencyId: number | null
  yearFrom: string
  yearTo: string
  condition: Condition | null
  text: string
}

export const EMPTY_FILTERS: FilterState = {
  countryId: null,
  currencyId: null,
  yearFrom: '',
  yearTo: '',
  condition: null,
  text: ''
}

export function isFilterEmpty(state: FilterState): boolean {
  return (
    state.countryId === null &&
    state.currencyId === null &&
    state.yearFrom.trim() === '' &&
    state.yearTo.trim() === '' &&
    state.condition === null &&
    state.text.trim() === ''
  )
}

/** True when a year field holds something that is not an integer (shown as an input error). */
export function isInvalidYear(raw: string): boolean {
  return Number.isNaN(parseInteger(raw))
}

/** Converts the toolbar state to the API filter. Empty or invalid fields are ignored. */
export function toBanknoteFilter(state: FilterState): BanknoteFilter {
  const filter: BanknoteFilter = {}
  if (state.countryId !== null) filter.countryId = state.countryId
  if (state.currencyId !== null) filter.currencyId = state.currencyId
  const yearFrom = parseInteger(state.yearFrom)
  if (yearFrom !== null && !Number.isNaN(yearFrom)) filter.yearFrom = yearFrom
  const yearTo = parseInteger(state.yearTo)
  if (yearTo !== null && !Number.isNaN(yearTo)) filter.yearTo = yearTo
  if (state.condition !== null) filter.condition = state.condition
  const text = state.text.trim()
  if (text !== '') filter.text = text
  return filter
}
