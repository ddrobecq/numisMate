import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS, parseApiError, type BanknoteInput } from '@shared/api'
import type { DatabaseHandle } from '../db/client'
import { bytesOf, expectApiError, fakeImageProcessor, openTestDatabase } from '../db/test-utils'

const ipcHandle = vi.fn()
vi.mock('electron', () => ({ ipcMain: { handle: (...args: unknown[]) => ipcHandle(...args) } }))

const { ApiError, buildHandlers, registerIpcHandlers, toIpcError } = await import('./register')

let database: DatabaseHandle

beforeEach(() => {
  database = openTestDatabase()
  ipcHandle.mockReset()
})
afterEach(() => database.close())

describe('buildHandlers', () => {
  it('provides a handler for every channel', () => {
    const handlers = buildHandlers(database.db, fakeImageProcessor)
    expect(Object.keys(handlers).sort()).toEqual(Object.values(IPC_CHANNELS).sort())
  })

  it('runs a full country / currency / banknote round trip', () => {
    const h = buildHandlers(database.db, fakeImageProcessor)
    const country = h[IPC_CHANNELS.countriesCreate]({ name: 'France', isoCode: 'fr' }) as { id: number }
    const currency = h[IPC_CHANNELS.currenciesCreate]({ name: 'Euro', isoCode: 'eur' }) as { id: number }
    const input: BanknoteInput = {
      countryId: country.id,
      currencyId: currency.id,
      faceValue: 20,
      issueYear: 2015,
      frontDescription: null,
      backDescription: null,
      watermarkDescription: null,
      widthMm: null,
      lengthMm: null,
      condition: 'XF',
      notes: null
    }
    const banknote = h[IPC_CHANNELS.banknotesCreate](input, { front: bytesOf('f') }) as { id: number; hasFrontImage: boolean }
    expect(banknote.hasFrontImage).toBe(true)
    expect(h[IPC_CHANNELS.banknotesList]({ condition: 'XF' })).toHaveLength(1)
    expect(h[IPC_CHANNELS.banknotesList](undefined)).toHaveLength(1)
    expect(h[IPC_CHANNELS.banknotesGet](banknote.id)).toMatchObject({ faceValue: 20 })
    expect(h[IPC_CHANNELS.banknotesUpdate](banknote.id, { ...input, faceValue: 50 }, { front: null })).toMatchObject({
      faceValue: 50,
      hasFrontImage: false
    })
    expectApiError(() => h[IPC_CHANNELS.countriesDelete](country.id), 'IN_USE')
    h[IPC_CHANNELS.banknotesDelete](banknote.id)
    h[IPC_CHANNELS.countriesDelete](country.id)
    h[IPC_CHANNELS.currenciesUpdate](currency.id, { name: 'Euro €', isoCode: 'EUR' })
    expect(h[IPC_CHANNELS.currenciesList]()).toEqual([{ id: currency.id, name: 'Euro €', isoCode: 'EUR' }])
    expect(h[IPC_CHANNELS.countriesList]()).toEqual([])
  })

  it('validates untrusted arguments before reaching the services', () => {
    const h = buildHandlers(database.db, fakeImageProcessor)
    expectApiError(() => h[IPC_CHANNELS.banknotesGet]('1'), 'VALIDATION')
    expectApiError(() => h[IPC_CHANNELS.countriesUpdate](1.5, { name: 'X', isoCode: null }), 'VALIDATION')
    expectApiError(() => h[IPC_CHANNELS.countriesCreate]('France'), 'VALIDATION')
    expectApiError(() => h[IPC_CHANNELS.banknotesCreate](null), 'VALIDATION')
    expectApiError(() => h[IPC_CHANNELS.banknotesList]({ yearFrom: 'old' }), 'VALIDATION')
    expectApiError(() => h[IPC_CHANNELS.banknotesUpdate](1, {}, { front: 'bytes' }), 'INVALID_IMAGE')
  })
})

describe('registerIpcHandlers', () => {
  it('registers every channel and encodes errors as "[CODE] message"', async () => {
    registerIpcHandlers(database.db, fakeImageProcessor)
    expect(ipcHandle).toHaveBeenCalledTimes(Object.keys(IPC_CHANNELS).length)

    const listener = ipcHandle.mock.calls.find(([channel]) => channel === IPC_CHANNELS.countriesDelete)?.[1] as (
      event: unknown,
      ...args: unknown[]
    ) => Promise<unknown>
    const error = await listener({}, 404).catch((e: unknown) => e)
    expect(parseApiError(error)).toEqual({ code: 'NOT_FOUND', message: 'Pays introuvable (id 404).' })

    const create = ipcHandle.mock.calls.find(([channel]) => channel === IPC_CHANNELS.countriesCreate)?.[1] as (
      event: unknown,
      ...args: unknown[]
    ) => Promise<unknown>
    await expect(create({}, { name: 'France', isoCode: 'FR' })).resolves.toMatchObject({ name: 'France' })
  })
})

describe('toIpcError', () => {
  it('keeps ApiError codes and wraps unexpected errors as INTERNAL', () => {
    expect(toIpcError(new ApiError('IN_USE', 'occupé')).message).toBe('[IN_USE] occupé')
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(toIpcError(new Error('boom')).message).toBe('[INTERNAL] boom')
    expect(toIpcError('raw').message).toBe('[INTERNAL] raw')
    consoleError.mockRestore()
  })
})
