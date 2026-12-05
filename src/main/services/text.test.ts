import { describe, expect, it } from 'vitest'
import { escapeLike, foldForSearch, frenchCollator, sameName, trimToNull } from './text'

describe('text helpers', () => {
  it('trimToNull trims and turns empty values into null', () => {
    expect(trimToNull('  abc ')).toBe('abc')
    expect(trimToNull('   ')).toBeNull()
    expect(trimToNull('')).toBeNull()
    expect(trimToNull(null)).toBeNull()
    expect(trimToNull(undefined)).toBeNull()
  })

  it('escapeLike escapes wildcards and the escape character', () => {
    expect(escapeLike('100%_a\\b')).toBe('100\\%\\_a\\\\b')
    expect(escapeLike('plain')).toBe('plain')
  })

  it('sameName ignores case but not accents', () => {
    expect(sameName('France', 'FRANCE')).toBe(true)
    expect(sameName('Pérou', 'Perou')).toBe(false)
  })

  it('frenchCollator sorts accented names naturally', () => {
    expect(['Zambie', 'Égypte', 'Allemagne', 'États-Unis', 'Espagne'].sort(frenchCollator.compare)).toEqual([
      'Allemagne',
      'Égypte',
      'Espagne',
      'États-Unis',
      'Zambie'
    ])
  })
})

describe('foldForSearch', () => {
  it('removes accents and lowercases', () => {
    expect(foldForSearch('État ÉGLISE Bavière')).toBe('etat eglise baviere')
  })
})
