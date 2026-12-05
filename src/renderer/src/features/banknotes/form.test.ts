import { describe, expect, it } from 'vitest'
import type { Banknote } from '@shared/api'
import { EMPTY_FORM, formFromBanknote, formToInput, hasErrors, validateForm, type BanknoteFormState } from './form'

const NOW = new Date('2026-06-01T00:00:00Z')

const valid: BanknoteFormState = { ...EMPTY_FORM, countryId: 1, currencyId: 2, faceValue: '10 000' }

describe('validateForm', () => {
  it('requires country, currency and face value', () => {
    const errors = validateForm(EMPTY_FORM, NOW)
    expect(errors.countryId).toBeDefined()
    expect(errors.currencyId).toBeDefined()
    expect(errors.faceValue).toBe('La valeur faciale est obligatoire')
    expect(hasErrors(errors)).toBe(true)
  })

  it('accepts a minimal valid form', () => {
    expect(hasErrors(validateForm(valid, NOW))).toBe(false)
  })

  it('rejects zero, negative or malformed face values', () => {
    expect(validateForm({ ...valid, faceValue: '0' }, NOW).faceValue).toMatch(/supérieure à 0/)
    expect(validateForm({ ...valid, faceValue: '-5' }, NOW).faceValue).toMatch(/supérieure à 0/)
    expect(validateForm({ ...valid, faceValue: 'dix' }, NOW).faceValue).toMatch(/invalide/)
    expect(validateForm({ ...valid, faceValue: '0,5' }, NOW).faceValue).toBeUndefined()
  })

  it('checks the year range', () => {
    expect(validateForm({ ...valid, issueYear: '1599' }, NOW).issueYear).toBe('Année entre 1600 et 2027')
    expect(validateForm({ ...valid, issueYear: '2028' }, NOW).issueYear).toBeDefined()
    expect(validateForm({ ...valid, issueYear: '1980,5' }, NOW).issueYear).toBeDefined()
    expect(validateForm({ ...valid, issueYear: '2027' }, NOW).issueYear).toBeUndefined()
  })

  it('checks dimensions', () => {
    const errors = validateForm({ ...valid, widthMm: '501', lengthMm: 'x' }, NOW)
    expect(errors.widthMm).toBe('Entre 0 et 500 mm')
    expect(errors.lengthMm).toBe('Nombre invalide')
    expect(validateForm({ ...valid, widthMm: '155,5', lengthMm: '77' }, NOW).widthMm).toBeUndefined()
  })
})

describe('formToInput', () => {
  it('parses numbers and turns blank strings into null', () => {
    expect(
      formToInput({
        ...valid,
        faceValue: '0,5',
        issueYear: ' 1995 ',
        widthMm: '155.5',
        lengthMm: '',
        condition: 'XF',
        frontDescription: '  Portrait  ',
        backDescription: '   ',
        notes: 'Achat 2020'
      })
    ).toEqual({
      countryId: 1,
      currencyId: 2,
      faceValue: 0.5,
      issueYear: 1995,
      widthMm: 155.5,
      lengthMm: null,
      condition: 'XF',
      frontDescription: 'Portrait',
      backDescription: null,
      watermarkDescription: null,
      notes: 'Achat 2020'
    })
  })

  it('throws on a form missing required fields', () => {
    expect(() => formToInput(EMPTY_FORM)).toThrow()
  })
})

describe('formFromBanknote', () => {
  it('round-trips with formToInput', () => {
    const banknote: Banknote = {
      id: 9,
      countryId: 4,
      currencyId: 5,
      faceValue: 2.5,
      issueYear: 1982,
      frontDescription: 'Recto',
      backDescription: null,
      watermarkDescription: 'Tête de lion',
      widthMm: 140,
      lengthMm: 70.5,
      condition: null,
      notes: null,
      hasFrontImage: true,
      hasBackImage: false,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z'
    }
    const state = formFromBanknote(banknote)
    expect(state.faceValue).toBe('2,5')
    expect(state.lengthMm).toBe('70,5')
    expect(state.backDescription).toBe('')
    expect(formToInput(state)).toEqual({
      countryId: 4,
      currencyId: 5,
      faceValue: 2.5,
      issueYear: 1982,
      frontDescription: 'Recto',
      backDescription: null,
      watermarkDescription: 'Tête de lion',
      widthMm: 140,
      lengthMm: 70.5,
      condition: null,
      notes: null
    })
  })
})
