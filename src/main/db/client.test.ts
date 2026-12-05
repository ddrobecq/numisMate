import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { count, eq } from 'drizzle-orm'
import { openDatabase, type DatabaseHandle } from './client'
import { banknotes, countries, currencies } from './schema'
import { ISO_COUNTRY_CODES, ISO_CURRENCY_CODES } from './seed-data'

const migrationsFolder = resolve('drizzle')
let handle: DatabaseHandle | undefined

afterEach(() => handle?.close())

describe('openDatabase', () => {
  it('applies migrations and seeds reference data', () => {
    handle = openDatabase({ filename: ':memory:', migrationsFolder })
    const { db } = handle
    expect(db.select({ value: count() }).from(countries).get()?.value).toBe(ISO_COUNTRY_CODES.length)
    expect(db.select({ value: count() }).from(currencies).get()?.value).toBe(ISO_CURRENCY_CODES.length)
    expect(db.select().from(countries).where(eq(countries.isoCode, 'FR')).get()?.name).toBe('France')
    expect(db.select().from(currencies).where(eq(currencies.isoCode, 'EUR')).get()?.name).toBe('Euro')
  })

  it('can skip seeding', () => {
    handle = openDatabase({ filename: ':memory:', migrationsFolder, seed: false })
    expect(handle.db.select({ value: count() }).from(countries).get()?.value).toBe(0)
  })

  it('enforces foreign keys and check constraints', () => {
    handle = openDatabase({ filename: ':memory:', migrationsFolder })
    const { db } = handle
    expect(() => db.insert(banknotes).values({ countryId: 9999, currencyId: 9999, faceValue: 10 }).run()).toThrow()

    const fr = db.select().from(countries).where(eq(countries.isoCode, 'FR')).get()
    const eur = db.select().from(currencies).where(eq(currencies.isoCode, 'EUR')).get()
    if (!fr || !eur) throw new Error('seed data missing')
    expect(() => db.insert(banknotes).values({ countryId: fr.id, currencyId: eur.id, faceValue: 0 }).run()).toThrow()

    const inserted = db
      .insert(banknotes)
      .values({ countryId: fr.id, currencyId: eur.id, faceValue: 20, condition: 'UNC' })
      .returning()
      .get()
    expect(inserted.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(() => db.delete(countries).where(eq(countries.id, fr.id)).run()).toThrow()
  })
})
