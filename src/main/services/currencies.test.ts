import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { DatabaseHandle } from '../db/client'
import { banknotes } from '../db/schema'
import { expectApiError, openTestDatabase } from '../db/test-utils'
import { createCountriesService } from './countries'
import { createCurrenciesService, type CurrenciesService } from './currencies'

let handle: DatabaseHandle
let service: CurrenciesService

beforeEach(() => {
  handle = openTestDatabase()
  service = createCurrenciesService(handle.db)
})
afterEach(() => handle.close())

describe('currencies service', () => {
  it('creates a currency with a trimmed name and an uppercase 3-letter code', () => {
    expect(service.create({ name: ' Euro ', isoCode: 'eur' })).toEqual({ id: expect.any(Number), name: 'Euro', isoCode: 'EUR' })
    expect(service.create({ name: 'Franc français', isoCode: '' }).isoCode).toBeNull()
  })

  it.each(['EU', 'EURO', 'E1R'])('rejects the invalid ISO code %s', (isoCode) => {
    expect(expectApiError(() => service.create({ name: 'Test', isoCode }), 'VALIDATION')).toMatch(/3 lettres/)
  })

  it('rejects an empty name', () => {
    expectApiError(() => service.create({ name: '', isoCode: 'EUR' }), 'VALIDATION')
  })

  it('lists currencies sorted by French name', () => {
    for (const name of ['Yen', 'Écu', 'dollar', 'Euro']) service.create({ name, isoCode: null })
    expect(service.list().map((c) => c.name)).toEqual(['dollar', 'Écu', 'Euro', 'Yen'])
  })

  it('rejects duplicates with a clear message', () => {
    service.create({ name: 'Euro', isoCode: 'EUR' })
    expect(expectApiError(() => service.create({ name: 'EURO', isoCode: null }), 'VALIDATION')).toBe(
      'Une monnaie nommée « EURO » existe déjà.'
    )
    expect(expectApiError(() => service.create({ name: 'Autre', isoCode: 'EUR' }), 'VALIDATION')).toBe(
      'Une monnaie avec le code « EUR » existe déjà.'
    )
  })

  it('updates and deletes, with NOT_FOUND for unknown ids', () => {
    const currency = service.create({ name: 'Mark', isoCode: null })
    expect(service.update(currency.id, { name: 'Mark allemand', isoCode: 'dem' }).isoCode).toBe('DEM')
    expectApiError(() => service.update(currency.id + 1, { name: 'X', isoCode: null }), 'NOT_FOUND')
    service.delete(currency.id)
    expectApiError(() => service.delete(currency.id), 'NOT_FOUND')
  })

  it('refuses to delete a currency used by a banknote', () => {
    const currency = service.create({ name: 'Euro', isoCode: 'EUR' })
    const country = createCountriesService(handle.db).create({ name: 'France', isoCode: 'FR' })
    handle.db.insert(banknotes).values({ countryId: country.id, currencyId: currency.id, faceValue: 5 }).run()
    expect(expectApiError(() => service.delete(currency.id), 'IN_USE')).toBe('Cette monnaie est utilisée par 1 billet(s).')
  })
})
