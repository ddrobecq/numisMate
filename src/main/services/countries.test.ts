import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { DatabaseHandle } from '../db/client'
import { banknotes } from '../db/schema'
import { expectApiError, openTestDatabase } from '../db/test-utils'
import { createCountriesService, type CountriesService } from './countries'
import { createCurrenciesService } from './currencies'

let handle: DatabaseHandle
let service: CountriesService

beforeEach(() => {
  handle = openTestDatabase()
  service = createCountriesService(handle.db)
})
afterEach(() => handle.close())

describe('countries service', () => {
  it('creates a country with a trimmed name and an uppercase ISO code', () => {
    const country = service.create({ name: '  France ', isoCode: ' fr ' })
    expect(country).toEqual({ id: expect.any(Number), name: 'France', isoCode: 'FR' })
  })

  it('stores an empty ISO code as null', () => {
    expect(service.create({ name: 'URSS', isoCode: '  ' }).isoCode).toBeNull()
    expect(service.create({ name: 'Yougoslavie', isoCode: null }).isoCode).toBeNull()
  })

  it('lists countries sorted by French name, ignoring accents and case', () => {
    for (const name of ['Zambie', 'États-Unis', 'allemagne', 'Égypte', 'Espagne']) service.create({ name, isoCode: null })
    expect(service.list().map((c) => c.name)).toEqual(['allemagne', 'Égypte', 'Espagne', 'États-Unis', 'Zambie'])
  })

  it('rejects an empty name', () => {
    expect(expectApiError(() => service.create({ name: '   ', isoCode: null }), 'VALIDATION')).toMatch(/nom du pays/)
  })

  it.each(['F', 'FRA', 'F1', 'É1'])('rejects the invalid ISO code %s', (isoCode) => {
    expectApiError(() => service.create({ name: 'Test', isoCode }), 'VALIDATION')
  })

  it('rejects duplicate names (case-insensitive) and duplicate codes', () => {
    service.create({ name: 'France', isoCode: 'FR' })
    expect(expectApiError(() => service.create({ name: 'france', isoCode: null }), 'VALIDATION')).toBe(
      'Un pays nommé « france » existe déjà.'
    )
    expect(expectApiError(() => service.create({ name: 'Autre', isoCode: 'fr' }), 'VALIDATION')).toBe(
      'Un pays avec le code « FR » existe déjà.'
    )
  })

  it('allows several countries without ISO code', () => {
    service.create({ name: 'URSS', isoCode: null })
    expect(() => service.create({ name: 'Yougoslavie', isoCode: null })).not.toThrow()
  })

  it('updates a country, keeping its own name and code available', () => {
    const country = service.create({ name: 'France', isoCode: 'FR' })
    expect(service.update(country.id, { name: 'FRANCE', isoCode: 'fr' })).toEqual({ id: country.id, name: 'FRANCE', isoCode: 'FR' })
    expect(service.list()).toEqual([{ id: country.id, name: 'FRANCE', isoCode: 'FR' }])
  })

  it('rejects an update that collides with another country', () => {
    service.create({ name: 'France', isoCode: 'FR' })
    const other = service.create({ name: 'Belgique', isoCode: 'BE' })
    expectApiError(() => service.update(other.id, { name: 'France', isoCode: 'BE' }), 'VALIDATION')
    expectApiError(() => service.update(other.id, { name: 'Belgique', isoCode: 'FR' }), 'VALIDATION')
  })

  it('reports NOT_FOUND for unknown ids', () => {
    expectApiError(() => service.update(999, { name: 'X', isoCode: null }), 'NOT_FOUND')
    expectApiError(() => service.delete(999), 'NOT_FOUND')
  })

  it('deletes an unused country', () => {
    const country = service.create({ name: 'France', isoCode: 'FR' })
    service.delete(country.id)
    expect(service.list()).toEqual([])
  })

  it('refuses to delete a country used by banknotes', () => {
    const country = service.create({ name: 'France', isoCode: 'FR' })
    const currency = createCurrenciesService(handle.db).create({ name: 'Franc', isoCode: null })
    handle.db.insert(banknotes).values([
      { countryId: country.id, currencyId: currency.id, faceValue: 10 },
      { countryId: country.id, currencyId: currency.id, faceValue: 20 }
    ]).run()
    expect(expectApiError(() => service.delete(country.id), 'IN_USE')).toBe('Ce pays est utilisé par 2 billet(s).')
    expect(service.list()).toHaveLength(1)
  })

  it('works on the seeded reference data', () => {
    const seeded = openTestDatabase(true)
    try {
      const countries = createCountriesService(seeded.db)
      const list = countries.list()
      expect(list.length).toBeGreaterThan(200)
      expectApiError(() => countries.create({ name: 'Pays inventé', isoCode: 'FR' }), 'VALIDATION')
    } finally {
      seeded.close()
    }
  })
})
