import { describe, expect, it } from 'vitest'
import { decimalToInput, parseDecimal, parseInteger } from './numbers'

describe('parseDecimal', () => {
  it('accepts comma or dot decimals and spaces as thousands separators', () => {
    expect(parseDecimal('0,5')).toBe(0.5)
    expect(parseDecimal('0.5')).toBe(0.5)
    expect(parseDecimal(' 10 000 ')).toBe(10000)
    expect(parseDecimal('1\u202f234,75')).toBe(1234.75)
  })
  it('reads a dot followed by three-digit groups as a thousands separator', () => {
    expect(parseDecimal('1.000')).toBe(1000)
    expect(parseDecimal('10.000.000')).toBe(10000000)
    expect(parseDecimal('1.5')).toBe(1.5)
    expect(parseDecimal('1.25')).toBe(1.25)
    expect(parseDecimal('1,000')).toBe(1)
  })
  it('returns null when empty and NaN when invalid', () => {
    expect(parseDecimal('')).toBeNull()
    expect(parseDecimal('   ')).toBeNull()
    expect(parseDecimal('abc')).toBeNaN()
    expect(parseDecimal('1,2,3')).toBeNaN()
    expect(parseDecimal('12e3')).toBeNaN()
    expect(parseDecimal(',5')).toBeNaN()
  })
})

describe('parseInteger', () => {
  it('rejects decimals', () => {
    expect(parseInteger('1995')).toBe(1995)
    expect(parseInteger('1995,5')).toBeNaN()
    expect(parseInteger('')).toBeNull()
  })
})

describe('decimalToInput', () => {
  it('round-trips through parseDecimal', () => {
    expect(decimalToInput(0.5)).toBe('0,5')
    expect(decimalToInput(null)).toBe('')
    expect(parseDecimal(decimalToInput(10000.25))).toBe(10000.25)
  })
})
