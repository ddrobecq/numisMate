import { describe, expect, it } from 'vitest'
import { expectApiError } from '../db/test-utils'
import { parseBanknoteFilter, parseImagesInput, requireBanknoteInput, requireId, requireReferenceInput } from './validate'

describe('IPC argument guards', () => {
  it('requireId accepts positive integers only', () => {
    expect(requireId(5)).toBe(5)
    for (const value of [0, -1, 1.5, NaN, Infinity, '1', null, undefined, {}, 2 ** 60]) {
      expectApiError(() => requireId(value), 'VALIDATION')
    }
  })

  it('requireReferenceInput checks the shape', () => {
    expect(requireReferenceInput({ name: 'France', isoCode: 'FR' })).toEqual({ name: 'France', isoCode: 'FR' })
    expect(requireReferenceInput({ name: 'URSS' })).toEqual({ name: 'URSS', isoCode: null })
    for (const value of [null, 'France', [], { isoCode: 'FR' }, { name: 1 }, { name: 'X', isoCode: 12 }]) {
      expectApiError(() => requireReferenceInput(value), 'VALIDATION')
    }
  })

  it('requireBanknoteInput requires an object', () => {
    expect(requireBanknoteInput({ faceValue: 1 })).toEqual({ faceValue: 1 })
    for (const value of [null, undefined, 3, [], new Uint8Array()]) {
      expectApiError(() => requireBanknoteInput(value), 'VALIDATION')
    }
  })

  it('parseImagesInput accepts bytes, null and absent keys', () => {
    const bytes = new Uint8Array([1])
    expect(parseImagesInput(undefined)).toBeUndefined()
    expect(parseImagesInput(null)).toBeUndefined()
    expect(parseImagesInput({})).toEqual({})
    expect(parseImagesInput({ front: bytes, back: null, other: 1 })).toEqual({ front: bytes, back: null })
    expect(parseImagesInput({ back: Buffer.from('x') })?.back).toBeInstanceOf(Uint8Array)
  })

  it('parseImagesInput rejects anything else', () => {
    for (const value of ['x', [1], { front: 'abc' }, { back: [1, 2] }, { front: new ArrayBuffer(2) }]) {
      expectApiError(() => parseImagesInput(value), 'INVALID_IMAGE')
    }
  })

  it('parseBanknoteFilter keeps valid criteria and ignores null ones', () => {
    expect(parseBanknoteFilter(undefined)).toEqual({})
    expect(parseBanknoteFilter({ countryId: null, text: null })).toEqual({})
    expect(
      parseBanknoteFilter({ countryId: 1, currencyId: 2, yearFrom: 1900, yearTo: 2000, condition: 'UNC', text: 'a', extra: 1 })
    ).toEqual({ countryId: 1, currencyId: 2, yearFrom: 1900, yearTo: 2000, condition: 'UNC', text: 'a' })
  })

  it.each([
    'abc',
    { countryId: 0 },
    { currencyId: '2' },
    { yearFrom: 1999.5 },
    { yearTo: 'x' },
    { condition: 'MINT' },
    { text: 42 }
  ])('parseBanknoteFilter rejects %j', (value) => {
    expectApiError(() => parseBanknoteFilter(value), 'VALIDATION')
  })
})
