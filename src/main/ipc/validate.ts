import type { BanknoteFilter, BanknoteImagesInput, BanknoteInput, CountryInput } from '@shared/api'
import { isCondition } from '@shared/condition'
import { ApiError } from '../errors'

/** Guards for arguments received over IPC: the renderer is not a trusted source. */

const invalid = (message: string): ApiError => new ApiError('VALIDATION', message)

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Uint8Array)
}

export function requireId(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) {
    throw invalid('Identifiant invalide : un entier positif est attendu.')
  }
  return value
}

/** Countries and currencies: { name: string, isoCode: string | null }. Content is validated by the service. */
export function requireReferenceInput(value: unknown): CountryInput {
  if (!isPlainObject(value)) throw invalid('Données invalides : un objet est attendu.')
  const { name, isoCode } = value
  if (typeof name !== 'string') throw invalid('Le nom est obligatoire.')
  if (isoCode !== null && isoCode !== undefined && typeof isoCode !== 'string') {
    throw invalid('Le code ISO doit être un texte.')
  }
  return { name, isoCode: isoCode ?? null }
}

/** Shape only: field-level checks live in normalizeBanknoteInput. */
export function requireBanknoteInput(value: unknown): BanknoteInput {
  if (!isPlainObject(value)) throw invalid('Données du billet invalides : un objet est attendu.')
  return value as unknown as BanknoteInput
}

export function parseImagesInput(value: unknown): BanknoteImagesInput | undefined {
  if (value === undefined || value === null) return undefined
  if (!isPlainObject(value)) throw new ApiError('INVALID_IMAGE', 'Images invalides : un objet est attendu.')
  const images: BanknoteImagesInput = {}
  for (const side of ['front', 'back'] as const) {
    const bytes = value[side]
    if (bytes === undefined) continue
    if (bytes !== null && !(bytes instanceof Uint8Array)) {
      throw new ApiError('INVALID_IMAGE', `Image ${side === 'front' ? 'du recto' : 'du verso'} invalide : octets attendus.`)
    }
    images[side] = bytes
  }
  return images
}

function optionalInteger(value: unknown, label: string, positive: boolean): number | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || (positive && value <= 0)) {
    throw invalid(`Filtre « ${label} » invalide : un entier est attendu.`)
  }
  return value
}

export function parseBanknoteFilter(value: unknown): BanknoteFilter {
  if (value === undefined || value === null) return {}
  if (!isPlainObject(value)) throw invalid('Filtre invalide : un objet est attendu.')

  const filter: BanknoteFilter = {}
  const countryId = optionalInteger(value['countryId'], 'pays', true)
  if (countryId !== undefined) filter.countryId = countryId
  const currencyId = optionalInteger(value['currencyId'], 'monnaie', true)
  if (currencyId !== undefined) filter.currencyId = currencyId
  const yearFrom = optionalInteger(value['yearFrom'], 'année minimale', false)
  if (yearFrom !== undefined) filter.yearFrom = yearFrom
  const yearTo = optionalInteger(value['yearTo'], 'année maximale', false)
  if (yearTo !== undefined) filter.yearTo = yearTo

  const condition = value['condition']
  if (condition !== undefined && condition !== null) {
    if (!isCondition(condition)) throw invalid('Filtre « état » invalide.')
    filter.condition = condition
  }

  const text = value['text']
  if (text !== undefined && text !== null) {
    if (typeof text !== 'string') throw invalid('Filtre « texte » invalide : un texte est attendu.')
    filter.text = text
  }
  return filter
}
