/**
 * IPC contract between the renderer and the main process.
 * This file is the single source of truth shared by all agents:
 * change it only through a dedicated, reviewed commit.
 */
import type { Condition } from './condition'

// ---------- Entities ----------

export interface Country {
  id: number
  /** ISO 3166-1 alpha-2 code, null for countries that no longer exist (e.g. USSR). */
  isoCode: string | null
  name: string
}

export type CountryInput = Omit<Country, 'id'>

export interface Currency {
  id: number
  /** ISO 4217 code, null for historical currencies without a current code. */
  isoCode: string | null
  name: string
}

export type CurrencyInput = Omit<Currency, 'id'>

export type BanknoteSide = 'front' | 'back'

export interface BanknoteInput {
  countryId: number
  currencyId: number
  faceValue: number
  issueYear: number | null
  frontDescription: string | null
  backDescription: string | null
  watermarkDescription: string | null
  widthMm: number | null
  lengthMm: number | null
  condition: Condition | null
  notes: string | null
}

export interface Banknote extends BanknoteInput {
  id: number
  hasFrontImage: boolean
  hasBackImage: boolean
  /** ISO 8601 timestamps. */
  createdAt: string
  updatedAt: string
}

/** Lightweight row for lists and gallery (never contains image bytes). */
export interface BanknoteSummary {
  id: number
  countryId: number
  countryName: string
  currencyId: number
  currencyName: string
  currencyIsoCode: string | null
  faceValue: number
  issueYear: number | null
  condition: Condition | null
  hasFrontImage: boolean
  hasBackImage: boolean
  updatedAt: string
}

/**
 * Image changes sent with create/update.
 * - key absent (undefined): keep the current image
 * - null: delete the image
 * - bytes: replace with this image (any format Electron's nativeImage reads: JPEG, PNG...)
 */
export interface BanknoteImagesInput {
  front?: Uint8Array | null
  back?: Uint8Array | null
}

export interface BanknoteFilter {
  countryId?: number
  currencyId?: number
  yearFrom?: number
  yearTo?: number
  condition?: Condition
  /** Case-insensitive search in front/back/watermark descriptions and notes. */
  text?: string
}

// ---------- API exposed on window.api ----------

export interface CrudApi<T, TInput> {
  list(): Promise<T[]>
  create(input: TInput): Promise<T>
  update(id: number, input: TInput): Promise<T>
  /** Rejects with an IN_USE error when banknotes still reference the row. */
  delete(id: number): Promise<void>
}

export interface NumisApi {
  countries: CrudApi<Country, CountryInput>
  currencies: CrudApi<Currency, CurrencyInput>
  banknotes: {
    list(filter?: BanknoteFilter): Promise<BanknoteSummary[]>
    get(id: number): Promise<Banknote | null>
    create(input: BanknoteInput, images?: BanknoteImagesInput): Promise<Banknote>
    update(id: number, input: BanknoteInput, images?: BanknoteImagesInput): Promise<Banknote>
    delete(id: number): Promise<void>
  }
}

// ---------- IPC channels ----------

export const IPC_CHANNELS = {
  countriesList: 'countries:list',
  countriesCreate: 'countries:create',
  countriesUpdate: 'countries:update',
  countriesDelete: 'countries:delete',
  currenciesList: 'currencies:list',
  currenciesCreate: 'currencies:create',
  currenciesUpdate: 'currencies:update',
  currenciesDelete: 'currencies:delete',
  banknotesList: 'banknotes:list',
  banknotesGet: 'banknotes:get',
  banknotesCreate: 'banknotes:create',
  banknotesUpdate: 'banknotes:update',
  banknotesDelete: 'banknotes:delete'
} as const

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS]

// ---------- Errors ----------

export type ApiErrorCode = 'NOT_FOUND' | 'IN_USE' | 'VALIDATION' | 'INVALID_IMAGE' | 'NOT_IMPLEMENTED' | 'INTERNAL'

/**
 * Electron only forwards `Error.message` across IPC, so the main process encodes
 * errors as "[CODE] human readable message (French)". Use formatApiError in main,
 * parseApiError in the renderer.
 */
export function formatApiError(code: ApiErrorCode, message: string): string {
  return `[${code}] ${message}`
}

export function parseApiError(error: unknown): { code: ApiErrorCode; message: string } {
  const raw = error instanceof Error ? error.message : String(error)
  const match = /\[(NOT_FOUND|IN_USE|VALIDATION|INVALID_IMAGE|NOT_IMPLEMENTED|INTERNAL)\] (.*)$/s.exec(raw)
  if (match?.[1] && match[2] !== undefined) {
    return { code: match[1] as ApiErrorCode, message: match[2] }
  }
  return { code: 'INTERNAL', message: raw }
}

// ---------- Images (custom protocol) ----------

export const IMAGE_PROTOCOL = 'numis-image'

export type ImageVariant = 'full' | 'thumb'

/**
 * URL usable in <img src>. Served by the main process from the banknote_image table.
 * Pass `version` (e.g. banknote.updatedAt) to bust the browser cache after an update.
 */
export function banknoteImageUrl(
  banknoteId: number,
  side: BanknoteSide,
  variant: ImageVariant = 'full',
  version?: string
): string {
  const query = new URLSearchParams({ variant })
  if (version) query.set('v', version)
  return `${IMAGE_PROTOCOL}://banknote/${banknoteId}/${side}?${query.toString()}`
}
