import { describe, expect, it } from 'vitest'
import { formatCondition, formatDimensions, formatFaceValue, formatNumber, formatResultCount } from './format'

describe('formatNumber', () => {
  it('uses French separators with plain spaces', () => {
    expect(formatNumber(10000)).toBe('10 000')
    expect(formatNumber(0.5)).toBe('0,5')
    expect(formatNumber(1234567.25)).toBe('1 234 567,25')
  })
})

describe('formatFaceValue', () => {
  it('appends the ISO code when known', () => {
    expect(formatFaceValue(10000, 'Francs CFA', 'XOF')).toBe('10 000 Francs CFA (XOF)')
  })
  it('omits the code for historical currencies', () => {
    expect(formatFaceValue(500, 'Rouble soviétique', null)).toBe('500 Rouble soviétique')
  })
})

describe('formatDimensions', () => {
  it('formats length × width', () => {
    expect(formatDimensions(155, 77.5)).toBe('155 × 77,5 mm')
  })
  it('marks a missing side and returns null when both are missing', () => {
    expect(formatDimensions(155, null)).toBe('155 × ? mm')
    expect(formatDimensions(null, null)).toBeNull()
  })
})

describe('formatCondition / formatResultCount', () => {
  it('labels conditions in French', () => {
    expect(formatCondition('UNC')).toBe('Neuf (UNC)')
    expect(formatCondition(null)).toBe('Non renseigné')
  })
  it('pluralises the result count', () => {
    expect(formatResultCount(0)).toBe('Aucun billet')
    expect(formatResultCount(1)).toBe('1 billet')
    expect(formatResultCount(1200)).toBe('1 200 billets')
  })
})
