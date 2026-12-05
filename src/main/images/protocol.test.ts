import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { banknoteImageUrl } from '@shared/api'
import type { DatabaseHandle } from '../db/client'
import { bytesOf, expectApiError, fakeImageProcessor, openTestDatabase } from '../db/test-utils'
import { createBanknotesService } from '../services/banknotes'
import { createCountriesService } from '../services/countries'
import { createCurrenciesService } from '../services/currencies'

const handle = vi.fn()
vi.mock('electron', () => ({ protocol: { handle: (...args: unknown[]) => handle(...args) } }))

const { handleImageRequest, parseImageUrl, registerImageProtocol, resolveImageRequest } = await import('./protocol')

let database: DatabaseHandle
let banknoteId: number

beforeEach(() => {
  database = openTestDatabase()
  const countryId = createCountriesService(database.db).create({ name: 'France', isoCode: 'FR' }).id
  const currencyId = createCurrenciesService(database.db).create({ name: 'Euro', isoCode: 'EUR' }).id
  const service = createBanknotesService({ db: database.db, imageProcessor: fakeImageProcessor })
  banknoteId = service.create(
    {
      countryId,
      currencyId,
      faceValue: 10,
      issueYear: null,
      frontDescription: null,
      backDescription: null,
      watermarkDescription: null,
      widthMm: null,
      lengthMm: null,
      condition: null,
      notes: null
    },
    { front: bytesOf('recto') }
  ).id
})
afterEach(() => database.close())

describe('parseImageUrl', () => {
  it('parses URLs built by banknoteImageUrl', () => {
    expect(parseImageUrl(banknoteImageUrl(12, 'front'))).toEqual({ banknoteId: 12, side: 'front', variant: 'full' })
    expect(parseImageUrl(banknoteImageUrl(3, 'back', 'thumb', '2026-01-01T00:00:00.000Z'))).toEqual({
      banknoteId: 3,
      side: 'back',
      variant: 'thumb'
    })
    expect(parseImageUrl('numis-image://banknote/7/front')).toEqual({ banknoteId: 7, side: 'front', variant: 'full' })
  })

  it.each([
    'not a url',
    'https://banknote/1/front',
    'numis-image://other/1/front',
    'numis-image://banknote/0/front',
    'numis-image://banknote/-1/front',
    'numis-image://banknote/abc/front',
    'numis-image://banknote/1.5/front',
    'numis-image://banknote/1/side',
    'numis-image://banknote/1/front/extra',
    'numis-image://banknote/1/front?variant=huge',
    'numis-image://banknote/99999999999999999999/front'
  ])('rejects %s', (url) => {
    expect(parseImageUrl(url)).toBeNull()
  })
})

describe('resolveImageRequest', () => {
  it('returns the full image or the thumbnail', () => {
    const full = resolveImageRequest(database.db, banknoteImageUrl(banknoteId, 'front'))
    expect(full?.mimeType).toBe('image/jpeg')
    expect(full?.bytes.toString()).toBe('full:recto')
    expect(resolveImageRequest(database.db, banknoteImageUrl(banknoteId, 'front', 'thumb'))?.bytes.toString()).toBe(
      'thumb:recto'
    )
  })

  it('returns null for missing images', () => {
    expect(resolveImageRequest(database.db, banknoteImageUrl(banknoteId, 'back'))).toBeNull()
    expect(resolveImageRequest(database.db, banknoteImageUrl(banknoteId + 1, 'front'))).toBeNull()
  })

  it('throws VALIDATION for malformed URLs', () => {
    expectApiError(() => resolveImageRequest(database.db, 'numis-image://banknote/x/front'), 'VALIDATION')
  })
})

describe('handleImageRequest', () => {
  it('answers 200 with content type and no-cache', async () => {
    const response = handleImageRequest(database.db, banknoteImageUrl(banknoteId, 'front', 'thumb'))
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('image/jpeg')
    expect(response.headers.get('Cache-Control')).toBe('no-cache')
    expect(await response.text()).toBe('thumb:recto')
  })

  it('answers 404 for a missing image and 400 for an invalid URL', () => {
    expect(handleImageRequest(database.db, banknoteImageUrl(banknoteId, 'back')).status).toBe(404)
    expect(handleImageRequest(database.db, 'numis-image://banknote/1/nope').status).toBe(400)
  })

  it('is wired to protocol.handle', async () => {
    registerImageProtocol(database.db)
    expect(handle).toHaveBeenCalledWith('numis-image', expect.any(Function))
    const handler = handle.mock.calls[0]?.[1] as (request: { url: string }) => Response
    const response = handler({ url: banknoteImageUrl(banknoteId, 'front') })
    expect(await response.text()).toBe('full:recto')
  })
})
