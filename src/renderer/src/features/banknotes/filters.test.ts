import { describe, expect, it } from 'vitest'
import { EMPTY_FILTERS, isFilterEmpty, isInvalidYear, toBanknoteFilter } from './filters'

describe('toBanknoteFilter', () => {
  it('returns an empty filter for the initial state', () => {
    expect(toBanknoteFilter(EMPTY_FILTERS)).toEqual({})
    expect(isFilterEmpty(EMPTY_FILTERS)).toBe(true)
  })

  it('maps every field', () => {
    expect(
      toBanknoteFilter({ countryId: 3, currencyId: 7, yearFrom: '1950', yearTo: ' 1990 ', condition: 'VF', text: '  lion ' })
    ).toEqual({ countryId: 3, currencyId: 7, yearFrom: 1950, yearTo: 1990, condition: 'VF', text: 'lion' })
  })

  it('ignores invalid years and blank text', () => {
    const state = { ...EMPTY_FILTERS, yearFrom: '19a0', yearTo: '1990,5', text: '   ' }
    expect(toBanknoteFilter(state)).toEqual({})
    expect(isFilterEmpty(state)).toBe(false)
    expect(isInvalidYear('19a0')).toBe(true)
    expect(isInvalidYear('')).toBe(false)
    expect(isInvalidYear('2001')).toBe(false)
  })
})
