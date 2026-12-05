import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { count, eq } from 'drizzle-orm'
import type { BanknoteInput } from '@shared/api'
import type { DatabaseHandle } from '../db/client'
import { banknoteImages } from '../db/schema'
import { bytesOf, expectApiError, fakeImageProcessor, openTestDatabase } from '../db/test-utils'
import { createBanknotesService, type BanknotesService } from './banknotes'
import { createCountriesService } from './countries'
import { createCurrenciesService } from './currencies'

let handle: DatabaseHandle
let service: BanknotesService
let ids: { france: number; egypt: number; usa: number; euro: number; franc: number; pound: number }

const CURRENT_YEAR = 2026

function input(overrides: Partial<BanknoteInput> = {}): BanknoteInput {
  return {
    countryId: ids.france,
    currencyId: ids.euro,
    faceValue: 10,
    issueYear: 2002,
    frontDescription: null,
    backDescription: null,
    watermarkDescription: null,
    widthMm: null,
    lengthMm: null,
    condition: null,
    notes: null,
    ...overrides
  }
}

function imageRows(banknoteId: number): { side: string; image: string; thumbnail: string }[] {
  return handle.db
    .select()
    .from(banknoteImages)
    .where(eq(banknoteImages.banknoteId, banknoteId))
    .all()
    .map((row) => ({ side: row.side, image: row.image.toString(), thumbnail: row.thumbnail.toString() }))
    .sort((a, b) => a.side.localeCompare(b.side))
}

beforeEach(() => {
  handle = openTestDatabase()
  const countries = createCountriesService(handle.db)
  const currencies = createCurrenciesService(handle.db)
  ids = {
    france: countries.create({ name: 'France', isoCode: 'FR' }).id,
    egypt: countries.create({ name: 'Égypte', isoCode: 'EG' }).id,
    usa: countries.create({ name: 'États-Unis', isoCode: 'US' }).id,
    euro: currencies.create({ name: 'Euro', isoCode: 'EUR' }).id,
    franc: currencies.create({ name: 'Franc', isoCode: null }).id,
    pound: currencies.create({ name: 'Livre égyptienne', isoCode: 'EGP' }).id
  }
  service = createBanknotesService({ db: handle.db, imageProcessor: fakeImageProcessor, currentYear: () => CURRENT_YEAR })
})
afterEach(() => handle.close())

describe('banknotes service: create / get', () => {
  it('creates a banknote, trimming texts and returning the full record', () => {
    const banknote = service.create(
      input({ frontDescription: '  Portail  ', backDescription: '   ', notes: ' rare ', condition: 'UNC', widthMm: 127, lengthMm: 62 })
    )
    expect(banknote).toMatchObject({
      id: expect.any(Number),
      countryId: ids.france,
      currencyId: ids.euro,
      faceValue: 10,
      issueYear: 2002,
      frontDescription: 'Portail',
      backDescription: null,
      notes: 'rare',
      condition: 'UNC',
      widthMm: 127,
      lengthMm: 62,
      hasFrontImage: false,
      hasBackImage: false
    })
    expect(banknote.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
    expect(service.get(banknote.id)).toEqual(banknote)
  })

  it('returns null from get for an unknown id', () => {
    expect(service.get(12345)).toBeNull()
  })

  it('stores images on create', () => {
    const banknote = service.create(input(), { front: bytesOf('recto'), back: bytesOf('verso') })
    expect(banknote.hasFrontImage).toBe(true)
    expect(banknote.hasBackImage).toBe(true)
    expect(imageRows(banknote.id)).toEqual([
      { side: 'back', image: 'full:verso', thumbnail: 'thumb:verso' },
      { side: 'front', image: 'full:recto', thumbnail: 'thumb:recto' }
    ])
  })

  it('writes nothing when an image is invalid', () => {
    expectApiError(() => service.create(input(), { front: bytesOf('ok'), back: new Uint8Array() }), 'INVALID_IMAGE')
    expect(service.list()).toEqual([])
    expect(handle.db.select({ value: count() }).from(banknoteImages).get()?.value).toBe(0)
  })

  it('rejects images that are not byte arrays', () => {
    const images = { front: 'not bytes' as unknown as Uint8Array }
    expectApiError(() => service.create(input(), images), 'INVALID_IMAGE')
  })
})

describe('banknotes service: validation', () => {
  const cases: [string, Partial<BanknoteInput>, RegExp][] = [
    ['missing country', { countryId: 0 }, /pays/],
    ['unknown country', { countryId: 999 }, /pays/],
    ['missing currency', { currencyId: -1 }, /monnaie/],
    ['unknown currency', { currencyId: 999 }, /monnaie/],
    ['zero face value', { faceValue: 0 }, /valeur faciale/],
    ['negative face value', { faceValue: -5 }, /valeur faciale/],
    ['infinite face value', { faceValue: Infinity }, /valeur faciale/],
    ['NaN face value', { faceValue: NaN }, /valeur faciale/],
    ['string face value', { faceValue: '10' as unknown as number }, /valeur faciale/],
    ['year too old', { issueYear: 1599 }, /année/],
    ['year in the future', { issueYear: CURRENT_YEAR + 2 }, /année/],
    ['decimal year', { issueYear: 2000.5 }, /année/],
    ['zero width', { widthMm: 0 }, /largeur/],
    ['width too large', { widthMm: 500.1 }, /largeur/],
    ['negative length', { lengthMm: -1 }, /longueur/],
    ['bad condition', { condition: 'NEW' as never }, /état/],
    ['non-string notes', { notes: 42 as unknown as string }, /notes/]
  ]

  it.each(cases)('rejects %s', (_label, overrides, message) => {
    expect(expectApiError(() => service.create(input(overrides)), 'VALIDATION')).toMatch(message)
  })

  it('accepts the boundaries', () => {
    expect(() => service.create(input({ issueYear: 1600, widthMm: 500, lengthMm: 0.1 }))).not.toThrow()
    expect(() => service.create(input({ issueYear: CURRENT_YEAR + 1 }))).not.toThrow()
    expect(() => service.create(input({ issueYear: null, faceValue: 0.5 }))).not.toThrow()
  })

  it('uses the real current year by default', () => {
    const real = createBanknotesService({ db: handle.db, imageProcessor: fakeImageProcessor })
    const nextYear = new Date().getFullYear() + 1
    expect(() => real.create(input({ issueYear: nextYear }))).not.toThrow()
    expectApiError(() => real.create(input({ issueYear: nextYear + 1 })), 'VALIDATION')
  })
})

describe('banknotes service: update', () => {
  it('updates fields and refreshes updatedAt', async () => {
    const created = service.create(input())
    // updated_at comes from SQLite's clock (millisecond precision): let it move on.
    await new Promise((resolve) => setTimeout(resolve, 5))
    const updated = service.update(created.id, input({ faceValue: 20, condition: 'VF' }))
    expect(updated.faceValue).toBe(20)
    expect(updated.condition).toBe('VF')
    expect(updated.createdAt).toBe(created.createdAt)
    expect(updated.updatedAt > created.updatedAt).toBe(true)
  })

  it('refreshes updatedAt when only images change', async () => {
    const created = service.create(input())
    await new Promise((resolve) => setTimeout(resolve, 5))
    const updated = service.update(created.id, input(), { front: bytesOf('new') })
    expect(updated.hasFrontImage).toBe(true)
    expect(updated.updatedAt > created.updatedAt).toBe(true)
  })

  it('replaces, deletes or keeps images depending on the key', () => {
    const created = service.create(input(), { front: bytesOf('f1'), back: bytesOf('b1') })

    // Absent keys keep the images.
    service.update(created.id, input(), {})
    service.update(created.id, input())
    expect(imageRows(created.id).map((row) => row.image)).toEqual(['full:b1', 'full:f1'])

    // Replace the front, keep the back.
    service.update(created.id, input(), { front: bytesOf('f2') })
    expect(imageRows(created.id).map((row) => row.image)).toEqual(['full:b1', 'full:f2'])

    // null deletes.
    const updated = service.update(created.id, input(), { back: null })
    expect(updated.hasBackImage).toBe(false)
    expect(updated.hasFrontImage).toBe(true)
    expect(imageRows(created.id).map((row) => row.side)).toEqual(['front'])

    // Deleting a missing image is harmless.
    expect(() => service.update(created.id, input(), { back: null })).not.toThrow()
  })

  it('rolls back the field update when the image step fails', () => {
    const created = service.create(input({ faceValue: 10 }), { front: bytesOf('f1') })
    expectApiError(() => service.update(created.id, input({ faceValue: 50 }), { front: new Uint8Array() }), 'INVALID_IMAGE')
    expect(service.get(created.id)?.faceValue).toBe(10)
    expect(imageRows(created.id).map((row) => row.image)).toEqual(['full:f1'])
  })

  it('reports NOT_FOUND for an unknown id and validates references', () => {
    expectApiError(() => service.update(999, input()), 'NOT_FOUND')
    const created = service.create(input())
    expectApiError(() => service.update(created.id, input({ countryId: 999 })), 'VALIDATION')
  })
})

describe('banknotes service: delete', () => {
  it('deletes a banknote and cascades to its images', () => {
    const created = service.create(input(), { front: bytesOf('f'), back: bytesOf('b') })
    const kept = service.create(input(), { front: bytesOf('k') })
    service.delete(created.id)
    expect(service.get(created.id)).toBeNull()
    expect(imageRows(created.id)).toEqual([])
    expect(imageRows(kept.id)).toHaveLength(1)
  })

  it('reports NOT_FOUND for an unknown id', () => {
    expectApiError(() => service.delete(999), 'NOT_FOUND')
  })
})

describe('banknotes service: list', () => {
  function seedList(): Record<string, number> {
    return {
      usa1: service.create(input({ countryId: ids.usa, currencyId: ids.euro, faceValue: 1, issueYear: 1990, notes: 'Washington' })).id,
      fr100: service.create(input({ faceValue: 100, issueYear: 2002, condition: 'UNC', frontDescription: 'Pont baroque' })).id,
      fr10b: service.create(input({ faceValue: 10, issueYear: 2013, condition: 'VF', backDescription: 'Viaduc 100% roman' })).id,
      fr10a: service.create(input({ faceValue: 10, issueYear: 2002, condition: 'VF', watermarkDescription: 'Portrait_Europe' })).id,
      frNoYear: service.create(input({ faceValue: 10, issueYear: null })).id,
      frFranc: service.create(input({ currencyId: ids.franc, faceValue: 50, issueYear: 1993, condition: 'F', notes: 'Saint-Exupéry' }), { front: bytesOf('x') }).id,
      egypt: service.create(input({ countryId: ids.egypt, currencyId: ids.pound, faceValue: 5, issueYear: 1980 }), { back: bytesOf('y') }).id
    }
  }

  it('returns summaries sorted by country, currency, face value and year', () => {
    const n = seedList()
    const list = service.list()
    expect(list.map((b) => b.id)).toEqual([n.egypt, n.usa1, n.fr10a, n.fr10b, n.frNoYear, n.fr100, n.frFranc])
    expect(list[0]).toEqual({
      id: n.egypt,
      countryId: ids.egypt,
      countryName: 'Égypte',
      currencyId: ids.pound,
      currencyName: 'Livre égyptienne',
      currencyIsoCode: 'EGP',
      faceValue: 5,
      issueYear: 1980,
      condition: null,
      hasFrontImage: false,
      hasBackImage: true,
      updatedAt: expect.any(String)
    })
    const franc = list.find((b) => b.id === n.frFranc)
    expect(franc).toMatchObject({ currencyName: 'Franc', currencyIsoCode: null, hasFrontImage: true, hasBackImage: false })
  })

  it('never exposes descriptions or image bytes in summaries', () => {
    seedList()
    for (const summary of service.list()) {
      expect(Object.keys(summary).sort()).toEqual(
        ['condition', 'countryId', 'countryName', 'currencyId', 'currencyIsoCode', 'currencyName', 'faceValue', 'hasBackImage', 'hasFrontImage', 'id', 'issueYear', 'updatedAt']
      )
    }
  })

  it('filters by country and currency', () => {
    const n = seedList()
    expect(service.list({ countryId: ids.egypt }).map((b) => b.id)).toEqual([n.egypt])
    expect(service.list({ currencyId: ids.franc }).map((b) => b.id)).toEqual([n.frFranc])
    expect(service.list({ countryId: ids.usa, currencyId: ids.euro }).map((b) => b.id)).toEqual([n.usa1])
    expect(service.list({ countryId: ids.egypt, currencyId: ids.euro })).toEqual([])
  })

  it('filters by year with inclusive bounds and excludes unknown years', () => {
    const n = seedList()
    expect(service.list({ yearFrom: 2002 }).map((b) => b.id)).toEqual([n.fr10a, n.fr10b, n.fr100])
    expect(service.list({ yearTo: 1990 }).map((b) => b.id)).toEqual([n.egypt, n.usa1])
    expect(service.list({ yearFrom: 1990, yearTo: 1993 }).map((b) => b.id)).toEqual([n.usa1, n.frFranc])
    expect(service.list({ yearFrom: 2002, yearTo: 2002 }).map((b) => b.id)).toEqual([n.fr10a, n.fr100])
  })

  it('filters by condition', () => {
    const n = seedList()
    expect(service.list({ condition: 'VF' }).map((b) => b.id)).toEqual([n.fr10a, n.fr10b])
    expect(service.list({ condition: 'P' })).toEqual([])
  })

  it('searches text case-insensitively in descriptions and notes', () => {
    const n = seedList()
    expect(service.list({ text: 'pont' }).map((b) => b.id)).toEqual([n.fr100])
    expect(service.list({ text: 'VIADUC' }).map((b) => b.id)).toEqual([n.fr10b])
    expect(service.list({ text: 'portrait' }).map((b) => b.id)).toEqual([n.fr10a])
    expect(service.list({ text: 'washington' }).map((b) => b.id)).toEqual([n.usa1])
    expect(service.list({ text: 'Exupéry' }).map((b) => b.id)).toEqual([n.frFranc])
    expect(service.list({ text: 'EXUPERY' }).map((b) => b.id)).toEqual([n.frFranc])
    expect(service.list({ text: '   ' })).toHaveLength(7)
  })

  it('ignores case and accents on non-ASCII letters', () => {
    const etat = service.create(input({ faceValue: 20, frontDescription: 'État de Bavière' })).id
    expect(service.list({ text: 'état' }).map((b) => b.id)).toEqual([etat])
    expect(service.list({ text: 'ETAT DE BAVIERE' }).map((b) => b.id)).toEqual([etat])
  })

  it('escapes LIKE wildcards in the text search', () => {
    const n = seedList()
    expect(service.list({ text: '%' }).map((b) => b.id)).toEqual([n.fr10b])
    expect(service.list({ text: '100%' }).map((b) => b.id)).toEqual([n.fr10b])
    expect(service.list({ text: '_' }).map((b) => b.id)).toEqual([n.fr10a])
    expect(service.list({ text: 'Portrait_' }).map((b) => b.id)).toEqual([n.fr10a])
    expect(service.list({ text: 'P_nt' })).toEqual([])
    expect(service.list({ text: '\\' })).toEqual([])
  })

  it('combines several criteria', () => {
    const n = seedList()
    expect(service.list({ countryId: ids.france, currencyId: ids.euro, condition: 'VF', yearFrom: 2010 }).map((b) => b.id)).toEqual([n.fr10b])
    expect(service.list({ countryId: ids.france, text: 'portrait', yearTo: 2002 }).map((b) => b.id)).toEqual([n.fr10a])
    expect(service.list({ countryId: ids.usa, condition: 'VF' })).toEqual([])
  })
})
