import { describe, expect, it } from 'vitest'
import { BANKNOTE } from '../testUtils'
import { buildLabelRows, formatLabelDimensions } from './labelContent'

const names = { countryName: 'Chine', currencyName: 'Yuan', currencyIsoCode: 'CNY' }

describe('buildLabelRows', () => {
  it('lists the label lines in order, like the paper model', () => {
    const rows = buildLabelRows(
      { ...BANKNOTE, faceValue: 1, issueYear: 1999, lengthMm: 130, widthMm: 62, frontDescription: 'Mao Zedong', backDescription: 'Lac de l’Ouest' },
      names
    )
    expect(rows).toEqual([
      { label: 'Pays d’origine', value: 'Chine', emphasis: true },
      { label: 'Valeur faciale', value: '1' },
      { label: 'Monnaie', value: 'Yuan (CNY)' },
      { label: 'Date d’émission', value: '1999' },
      { label: 'Dimension', value: '130 x 62' },
      { label: 'Avers', value: 'Mao Zedong' },
      { label: 'Revers', value: 'Lac de l’Ouest' }
    ])
  })

  it('leaves out empty lines and currencies without ISO code keep their name', () => {
    const rows = buildLabelRows(
      { ...BANKNOTE, faceValue: 10000, issueYear: null, lengthMm: null, widthMm: null, frontDescription: '  ', backDescription: null },
      { countryName: 'URSS', currencyName: 'Rouble soviétique', currencyIsoCode: null }
    )
    expect(rows.map((r) => r.label)).toEqual(['Pays d’origine', 'Valeur faciale', 'Monnaie'])
    expect(rows[1]?.value).toBe('10 000')
    expect(rows[2]?.value).toBe('Rouble soviétique')
  })
})

describe('formatLabelDimensions', () => {
  it('formats length x width without unit', () => {
    expect(formatLabelDimensions(130, 62.5)).toBe('130 x 62,5')
    expect(formatLabelDimensions(null, 62)).toBe('? x 62')
    expect(formatLabelDimensions(null, null)).toBeNull()
  })
})
