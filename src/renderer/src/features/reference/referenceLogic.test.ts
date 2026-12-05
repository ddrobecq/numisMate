import { describe, expect, it } from 'vitest'
import {
  filterReferenceItems,
  hasErrors,
  normalizeForSearch,
  sanitizeIsoCodeInput,
  sortReferenceItems,
  toReferenceInput,
  validateReferenceForm,
  type ReferenceItem
} from './referenceLogic'

const items: ReferenceItem[] = [
  { id: 1, name: 'France', isoCode: 'FR' },
  { id: 2, name: "Côte d'Ivoire", isoCode: 'CI' },
  { id: 3, name: 'URSS', isoCode: null },
  { id: 4, name: 'Égypte', isoCode: 'EG' },
  { id: 5, name: 'Allemagne', isoCode: 'DE' },
  { id: 6, name: 'Yougoslavie', isoCode: null }
]

const names = (rows: ReferenceItem[]) => rows.map((r) => r.name)

describe('normalizeForSearch', () => {
  it('removes accents, lowercases and trims', () => {
    expect(normalizeForSearch("  Côte d'IVOIRE ")).toBe("cote d'ivoire")
    expect(normalizeForSearch('Égypte')).toBe('egypte')
    expect(normalizeForSearch('Øre')).toBe('øre')
  })
})

describe('filterReferenceItems', () => {
  it('returns every row for an empty or blank query', () => {
    expect(filterReferenceItems(items, '   ')).toHaveLength(items.length)
  })

  it('matches the name regardless of accents and case', () => {
    expect(names(filterReferenceItems(items, 'egy'))).toEqual(['Égypte'])
    expect(names(filterReferenceItems(items, 'COTE'))).toEqual(["Côte d'Ivoire"])
    expect(names(filterReferenceItems(items, 'éGYPTE'))).toEqual(['Égypte'])
  })

  it('matches the ISO code and ignores rows without code', () => {
    expect(names(filterReferenceItems(items, 'de'))).toEqual(['Allemagne'])
    expect(names(filterReferenceItems(items, 'fr'))).toEqual(['France'])
  })

  it('does not mutate the input', () => {
    const copy = [...items]
    filterReferenceItems(items, 'x')
    expect(items).toEqual(copy)
  })
})

describe('sortReferenceItems', () => {
  it('sorts by name with French collation (accents do not push to the end)', () => {
    expect(names(sortReferenceItems(items, 'name', 'asc'))).toEqual([
      'Allemagne',
      "Côte d'Ivoire",
      'Égypte',
      'France',
      'URSS',
      'Yougoslavie'
    ])
    expect(names(sortReferenceItems(items, 'name', 'desc'))[0]).toBe('Yougoslavie')
  })

  it('sorts by code, rows without code last in both directions', () => {
    expect(names(sortReferenceItems(items, 'isoCode', 'asc'))).toEqual([
      "Côte d'Ivoire",
      'Allemagne',
      'Égypte',
      'France',
      'URSS',
      'Yougoslavie'
    ])
    expect(names(sortReferenceItems(items, 'isoCode', 'desc'))).toEqual([
      'France',
      'Égypte',
      'Allemagne',
      "Côte d'Ivoire",
      'URSS',
      'Yougoslavie'
    ])
  })

  it('returns a new array', () => {
    const sorted = sortReferenceItems(items, 'name', 'asc')
    expect(sorted).not.toBe(items)
    expect(items[0]?.name).toBe('France')
  })
})

describe('sanitizeIsoCodeInput', () => {
  it('uppercases, drops non letters and truncates', () => {
    expect(sanitizeIsoCodeInput('fr', 2)).toBe('FR')
    expect(sanitizeIsoCodeInput('e-u r9o', 3)).toBe('EUR')
    expect(sanitizeIsoCodeInput('éUR', 3)).toBe('EUR')
    expect(sanitizeIsoCodeInput('FRA', 2)).toBe('FR')
  })
})

describe('validateReferenceForm', () => {
  const country = { isoLength: 2, existing: items }

  it('accepts a name alone (ISO code is optional)', () => {
    expect(validateReferenceForm({ name: 'Zaïre', isoCode: '' }, country)).toEqual({})
  })

  it('requires a non blank name', () => {
    expect(validateReferenceForm({ name: '   ', isoCode: '' }, country).name).toBe('Le nom est obligatoire.')
  })

  it('limits the name length', () => {
    expect(validateReferenceForm({ name: 'a'.repeat(101), isoCode: '' }, country).name).toMatch(/100 caractères/)
  })

  it('checks the code length for the entity', () => {
    expect(validateReferenceForm({ name: 'Zaïre', isoCode: 'Z' }, country).isoCode).toMatch(/exactement 2 lettres/)
    expect(validateReferenceForm({ name: 'Zaïre', isoCode: 'ZR' }, country)).toEqual({})
    const currency = { isoLength: 3 }
    expect(validateReferenceForm({ name: 'Zaïre', isoCode: 'ZR' }, currency).isoCode).toMatch(/exactement 3 lettres/)
    expect(validateReferenceForm({ name: 'Zaïre', isoCode: 'ZRZ' }, currency)).toEqual({})
  })

  it('rejects lowercase or non letter codes', () => {
    expect(validateReferenceForm({ name: 'X', isoCode: 'fr' }, { isoLength: 2 }).isoCode).toBeDefined()
    expect(validateReferenceForm({ name: 'X', isoCode: 'F1' }, { isoLength: 2 }).isoCode).toBeDefined()
  })

  it('detects duplicate names (accent and case insensitive) and codes', () => {
    expect(validateReferenceForm({ name: 'egypte', isoCode: '' }, country).name).toBe('Ce nom existe déjà.')
    expect(validateReferenceForm({ name: 'Gaule', isoCode: 'FR' }, country).isoCode).toBe('Ce code ISO est déjà utilisé.')
  })

  it('ignores the edited row in the duplicate check', () => {
    expect(validateReferenceForm({ name: 'France', isoCode: 'FR' }, { ...country, editedId: 1 })).toEqual({})
  })
})

describe('hasErrors / toReferenceInput', () => {
  it('reports errors', () => {
    expect(hasErrors({})).toBe(false)
    expect(hasErrors({ isoCode: 'x' })).toBe(true)
  })

  it('trims and converts an empty code to null', () => {
    expect(toReferenceInput({ name: '  Zaïre ', isoCode: '' })).toEqual({ name: 'Zaïre', isoCode: null })
    expect(toReferenceInput({ name: 'Zaïre', isoCode: 'ZR' })).toEqual({ name: 'Zaïre', isoCode: 'ZR' })
  })
})
