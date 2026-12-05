import { ipcMain, type IpcMainInvokeEvent } from 'electron'
import { formatApiError, IPC_CHANNELS, type IpcChannel } from '@shared/api'
import type { AppDatabase } from '../db/client'
import { ApiError } from '../errors'
import { nativeImageProcessor, type ImageProcessor } from '../images/process'
import { createBanknotesService } from '../services/banknotes'
import { createCountriesService } from '../services/countries'
import { createCurrenciesService } from '../services/currencies'
import {
  parseBanknoteFilter,
  parseImagesInput,
  requireBanknoteInput,
  requireId,
  requireReferenceInput
} from './validate'

export { ApiError }

type Handler = (...args: unknown[]) => unknown

export function toIpcError(error: unknown): Error {
  if (error instanceof ApiError) return new Error(formatApiError(error.code, error.message))
  console.error('Unexpected IPC error', error)
  const message = error instanceof Error ? error.message : String(error)
  return new Error(formatApiError('INTERNAL', message))
}

/** Builds the handler of every channel declared in IPC_CHANNELS; every argument is validated. */
export function buildHandlers(db: AppDatabase, imageProcessor: ImageProcessor = nativeImageProcessor): Record<IpcChannel, Handler> {
  const countries = createCountriesService(db)
  const currencies = createCurrenciesService(db)
  const banknotes = createBanknotesService({ db, imageProcessor })

  return {
    [IPC_CHANNELS.countriesList]: () => countries.list(),
    [IPC_CHANNELS.countriesCreate]: (input) => countries.create(requireReferenceInput(input)),
    [IPC_CHANNELS.countriesUpdate]: (id, input) => countries.update(requireId(id), requireReferenceInput(input)),
    [IPC_CHANNELS.countriesDelete]: (id) => countries.delete(requireId(id)),

    [IPC_CHANNELS.currenciesList]: () => currencies.list(),
    [IPC_CHANNELS.currenciesCreate]: (input) => currencies.create(requireReferenceInput(input)),
    [IPC_CHANNELS.currenciesUpdate]: (id, input) => currencies.update(requireId(id), requireReferenceInput(input)),
    [IPC_CHANNELS.currenciesDelete]: (id) => currencies.delete(requireId(id)),

    [IPC_CHANNELS.banknotesList]: (filter) => banknotes.list(parseBanknoteFilter(filter)),
    [IPC_CHANNELS.banknotesGet]: (id) => banknotes.get(requireId(id)),
    [IPC_CHANNELS.banknotesCreate]: (input, images) =>
      banknotes.create(requireBanknoteInput(input), parseImagesInput(images)),
    [IPC_CHANNELS.banknotesUpdate]: (id, input, images) =>
      banknotes.update(requireId(id), requireBanknoteInput(input), parseImagesInput(images)),
    [IPC_CHANNELS.banknotesDelete]: (id) => banknotes.delete(requireId(id))
  }
}

export function registerIpcHandlers(db: AppDatabase, imageProcessor: ImageProcessor = nativeImageProcessor): void {
  for (const [channel, handler] of Object.entries(buildHandlers(db, imageProcessor))) {
    ipcMain.handle(channel, async (_event: IpcMainInvokeEvent, ...args: unknown[]) => {
      try {
        return await handler(...args)
      } catch (error) {
        throw toIpcError(error)
      }
    })
  }
}
