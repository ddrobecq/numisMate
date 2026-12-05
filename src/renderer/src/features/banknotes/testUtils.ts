import { vi, type Mock } from 'vitest'
import type { Banknote, BanknoteSummary, Country, Currency, NumisApi } from '@shared/api'

export const COUNTRIES: Country[] = [
  { id: 1, isoCode: 'FR', name: 'France' },
  { id: 2, isoCode: 'SN', name: 'Sénégal' }
]

export const CURRENCIES: Currency[] = [
  { id: 10, isoCode: 'XOF', name: 'Francs CFA' },
  { id: 11, isoCode: 'EUR', name: 'Euro' }
]

export const SUMMARIES: BanknoteSummary[] = [
  {
    id: 100,
    countryId: 2,
    countryName: 'Sénégal',
    currencyId: 10,
    currencyName: 'Francs CFA',
    currencyIsoCode: 'XOF',
    faceValue: 10000,
    issueYear: 2003,
    condition: 'VF',
    hasFrontImage: true,
    hasBackImage: false,
    updatedAt: '2026-01-01T00:00:00Z'
  },
  {
    id: 101,
    countryId: 1,
    countryName: 'France',
    currencyId: 11,
    currencyName: 'Euro',
    currencyIsoCode: 'EUR',
    faceValue: 0.5,
    issueYear: null,
    condition: null,
    hasFrontImage: false,
    hasBackImage: false,
    updatedAt: '2026-01-01T00:00:00Z'
  }
]

export const BANKNOTE: Banknote = {
  id: 100,
  countryId: 2,
  currencyId: 10,
  faceValue: 10000,
  issueYear: 2003,
  frontDescription: 'Portrait de femme',
  backDescription: null,
  watermarkDescription: 'Tête de lion',
  widthMm: 155,
  lengthMm: 77,
  condition: 'VF',
  notes: null,
  hasFrontImage: true,
  hasBackImage: false,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z'
}

export type ApiMock = { [K in keyof NumisApi]: { [M in keyof NumisApi[K]]: Mock } }

/** window.api mock; every method is a vi.fn() resolving with sample data. */
export function mockApi(): ApiMock {
  const api: ApiMock = {
    countries: { list: vi.fn().mockResolvedValue(COUNTRIES), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    currencies: { list: vi.fn().mockResolvedValue(CURRENCIES), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    banknotes: {
      list: vi.fn().mockResolvedValue(SUMMARIES),
      get: vi.fn().mockResolvedValue(BANKNOTE),
      create: vi.fn().mockResolvedValue(BANKNOTE),
      update: vi.fn().mockResolvedValue(BANKNOTE),
      delete: vi.fn().mockResolvedValue(undefined)
    }
  }
  window.api = api as unknown as NumisApi
  return api
}
