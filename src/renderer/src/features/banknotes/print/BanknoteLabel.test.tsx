import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import BanknoteLabel, { LABEL_WIDTH_MM } from './BanknoteLabel'

describe('BanknoteLabel', () => {
  it('never exceeds 8 cm wide, border included', () => {
    render(<BanknoteLabel rows={[{ label: 'Pays d’origine', value: 'Chine', emphasis: true }]} />)
    const label = screen.getByTestId('banknote-label')
    expect(LABEL_WIDTH_MM).toBeLessThanOrEqual(80)
    expect(label.style.width).toBe(`${LABEL_WIDTH_MM}mm`)
    expect(label.style.maxWidth).toBe(`${LABEL_WIDTH_MM}mm`)
    expect(label.style.boxSizing).toBe('border-box')
  })

  it('shows each label with its value', () => {
    render(
      <BanknoteLabel
        rows={[
          { label: 'Valeur faciale', value: '1' },
          { label: 'Revers', value: 'Lac de l’Ouest' }
        ]}
      />
    )
    expect(screen.getByText('Valeur faciale')).toBeDefined()
    expect(screen.getByText('Lac de l’Ouest')).toBeDefined()
  })
})
