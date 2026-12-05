import { and, asc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm'
import type {
  Banknote,
  BanknoteFilter,
  BanknoteImagesInput,
  BanknoteInput,
  BanknoteSide,
  BanknoteSummary
} from '@shared/api'
import { isCondition } from '@shared/condition'
import type { AppDatabase } from '../db/client'
import { banknoteImages, banknotes, countries, currencies } from '../db/schema'
import { ApiError } from '../errors'
import type { ImageProcessor, ProcessedImage } from '../images/process'
import { escapeLike, foldForSearch, frenchCollator, SEARCH_FOLD_FUNCTION, trimToNull } from './text'

export const MIN_ISSUE_YEAR = 1600
export const MAX_DIMENSION_MM = 500
/** Upper bound on uploaded bytes per image, checked before decoding. */
export const MAX_IMAGE_BYTES = 50 * 1024 * 1024

const SIDES: readonly BanknoteSide[] = ['front', 'back']

const NOW_ISO = sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`

export interface BanknotesService {
  list(filter?: BanknoteFilter): BanknoteSummary[]
  get(id: number): Banknote | null
  create(input: BanknoteInput, images?: BanknoteImagesInput): Banknote
  update(id: number, input: BanknoteInput, images?: BanknoteImagesInput): Banknote
  delete(id: number): void
}

export interface BanknotesServiceDeps {
  db: AppDatabase
  imageProcessor: ImageProcessor
  /** Clock used for the issue year upper bound (tests). */
  currentYear?: () => number
}

function hasImage(side: BanknoteSide): SQL<number> {
  return sql<number>`exists (select 1 from ${banknoteImages} where ${banknoteImages.banknoteId} = ${banknotes.id} and ${banknoteImages.side} = ${side})`
}

const invalid = (message: string): ApiError => new ApiError('VALIDATION', message)

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function optionalText(value: unknown, label: string): string | null {
  if (value === null || value === undefined) return null
  if (typeof value !== 'string') throw invalid(`Le champ « ${label} » doit être un texte.`)
  return trimToNull(value)
}

function optionalDimension(value: unknown, label: string): number | null {
  if (value === null || value === undefined) return null
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value > MAX_DIMENSION_MM) {
    throw invalid(`La ${label} doit être un nombre strictement positif et au plus égal à ${MAX_DIMENSION_MM} mm.`)
  }
  return value
}

/** Validates and normalizes a BanknoteInput coming from an untrusted caller (references checked separately). */
export function normalizeBanknoteInput(raw: BanknoteInput, currentYear: number): BanknoteInput {
  const input = raw as unknown as Record<string, unknown>
  if (typeof input !== 'object' || input === null) throw invalid('Les données du billet sont invalides.')

  if (!isPositiveInteger(input['countryId'])) throw invalid('Le champ « pays » est obligatoire.')
  if (!isPositiveInteger(input['currencyId'])) throw invalid('Le champ « monnaie » est obligatoire.')

  const faceValue = input['faceValue']
  if (typeof faceValue !== 'number' || !Number.isFinite(faceValue) || faceValue <= 0) {
    throw invalid('La valeur faciale doit être un nombre strictement positif.')
  }

  const issueYear = input['issueYear'] ?? null
  const maxYear = currentYear + 1
  if (
    issueYear !== null &&
    (typeof issueYear !== 'number' || !Number.isInteger(issueYear) || issueYear < MIN_ISSUE_YEAR || issueYear > maxYear)
  ) {
    throw invalid(`L'année d'émission doit être un entier compris entre ${MIN_ISSUE_YEAR} et ${maxYear}.`)
  }

  const condition = input['condition'] ?? null
  if (condition !== null && !isCondition(condition)) throw invalid("L'état de conservation est invalide.")

  return {
    countryId: input['countryId'],
    currencyId: input['currencyId'],
    faceValue,
    issueYear,
    frontDescription: optionalText(input['frontDescription'], 'description du recto'),
    backDescription: optionalText(input['backDescription'], 'description du verso'),
    watermarkDescription: optionalText(input['watermarkDescription'], 'description du filigrane'),
    widthMm: optionalDimension(input['widthMm'], 'largeur'),
    lengthMm: optionalDimension(input['lengthMm'], 'longueur'),
    condition,
    notes: optionalText(input['notes'], 'notes')
  }
}

type ImageChanges = Partial<Record<BanknoteSide, ProcessedImage | null>>

export function createBanknotesService({
  db,
  imageProcessor,
  currentYear = () => new Date().getFullYear()
}: BanknotesServiceDeps): BanknotesService {
  function assertReferences(input: BanknoteInput): void {
    const country = db.select({ id: countries.id }).from(countries).where(eq(countries.id, input.countryId)).get()
    if (!country) throw invalid('Le pays sélectionné est introuvable.')
    const currency = db.select({ id: currencies.id }).from(currencies).where(eq(currencies.id, input.currencyId)).get()
    if (!currency) throw invalid('La monnaie sélectionnée est introuvable.')
  }

  /** Decodes images before opening the transaction: an invalid image aborts without any write. */
  function processImages(images: BanknoteImagesInput | undefined): ImageChanges {
    const changes: ImageChanges = {}
    if (!images) return changes
    for (const side of SIDES) {
      const bytes = images[side]
      if (bytes === undefined) continue
      if (bytes === null) {
        changes[side] = null
        continue
      }
      if (!(bytes instanceof Uint8Array)) throw new ApiError('INVALID_IMAGE', "Le format de l'image est invalide.")
      if (bytes.byteLength > MAX_IMAGE_BYTES) {
        throw new ApiError('INVALID_IMAGE', "L'image est trop volumineuse (50 Mo au maximum).")
      }
      changes[side] = imageProcessor.process(bytes)
    }
    return changes
  }

  function applyImages(tx: AppDatabase, banknoteId: number, changes: ImageChanges): void {
    for (const side of SIDES) {
      const change = changes[side]
      if (change === undefined) continue
      if (change === null) {
        tx.delete(banknoteImages)
          .where(and(eq(banknoteImages.banknoteId, banknoteId), eq(banknoteImages.side, side)))
          .run()
        continue
      }
      tx.insert(banknoteImages)
        .values({ banknoteId, side, ...change })
        .onConflictDoUpdate({
          target: [banknoteImages.banknoteId, banknoteImages.side],
          set: { mimeType: change.mimeType, image: change.image, thumbnail: change.thumbnail }
        })
        .run()
    }
  }

  function get(id: number): Banknote | null {
    const row = db.select().from(banknotes).where(eq(banknotes.id, id)).get()
    if (!row) return null
    // Only the side column: image BLOBs are served by the numis-image:// protocol.
    const sides = new Set(
      db.select({ side: banknoteImages.side }).from(banknoteImages).where(eq(banknoteImages.banknoteId, id)).all()
        .map((image) => image.side)
    )
    return { ...row, hasFrontImage: sides.has('front'), hasBackImage: sides.has('back') }
  }

  function mustGet(id: number): Banknote {
    const banknote = get(id)
    if (!banknote) throw new ApiError('NOT_FOUND', `Billet introuvable (id ${id}).`)
    return banknote
  }

  return {
    list(filter = {}) {
      const conditions: SQL[] = []
      if (filter.countryId !== undefined) conditions.push(eq(banknotes.countryId, filter.countryId))
      if (filter.currencyId !== undefined) conditions.push(eq(banknotes.currencyId, filter.currencyId))
      if (filter.yearFrom !== undefined) conditions.push(gte(banknotes.issueYear, filter.yearFrom))
      if (filter.yearTo !== undefined) conditions.push(lte(banknotes.issueYear, filter.yearTo))
      if (filter.condition !== undefined) conditions.push(eq(banknotes.condition, filter.condition))
      const text = filter.text?.trim()
      if (text) {
        const pattern = `%${escapeLike(foldForSearch(text))}%`
        const columns = [banknotes.frontDescription, banknotes.backDescription, banknotes.watermarkDescription, banknotes.notes]
        // Raw SQL: case/accent folding goes through a function registered in openDatabase
        // (SQLite LIKE only folds ASCII), and Drizzle's like() has no ESCAPE clause.
        const fold = sql.raw(SEARCH_FOLD_FUNCTION)
        const matches = or(...columns.map((column) => sql`${fold}(${column}) like ${pattern} escape '\\'`))
        if (matches) conditions.push(matches)
      }

      const rows = db
        .select({
          id: banknotes.id,
          countryId: banknotes.countryId,
          countryName: countries.name,
          currencyId: banknotes.currencyId,
          currencyName: currencies.name,
          currencyIsoCode: currencies.isoCode,
          faceValue: banknotes.faceValue,
          issueYear: banknotes.issueYear,
          condition: banknotes.condition,
          hasFrontImage: hasImage('front'),
          hasBackImage: hasImage('back'),
          updatedAt: banknotes.updatedAt
        })
        .from(banknotes)
        .innerJoin(countries, eq(countries.id, banknotes.countryId))
        .innerJoin(currencies, eq(currencies.id, banknotes.currencyId))
        .where(and(...conditions))
        .orderBy(asc(banknotes.id))
        .all()

      return rows
        .map((row) => ({ ...row, hasFrontImage: Boolean(row.hasFrontImage), hasBackImage: Boolean(row.hasBackImage) }))
        .sort(
          (a, b) =>
            frenchCollator.compare(a.countryName, b.countryName) ||
            frenchCollator.compare(a.currencyName, b.currencyName) ||
            a.faceValue - b.faceValue ||
            // Unknown years last.
            (a.issueYear ?? Number.MAX_SAFE_INTEGER) - (b.issueYear ?? Number.MAX_SAFE_INTEGER) ||
            a.id - b.id
        )
    },

    get,

    create(rawInput, images) {
      const input = normalizeBanknoteInput(rawInput, currentYear())
      const changes = processImages(images)
      const id = db.transaction((tx) => {
        assertReferences(input)
        const inserted = tx.insert(banknotes).values(input).returning({ id: banknotes.id }).get()
        applyImages(tx, inserted.id, changes)
        return inserted.id
      })
      return mustGet(id)
    },

    update(id, rawInput, images) {
      const input = normalizeBanknoteInput(rawInput, currentYear())
      const changes = processImages(images)
      db.transaction((tx) => {
        const existing = tx.select({ id: banknotes.id }).from(banknotes).where(eq(banknotes.id, id)).get()
        if (!existing) throw new ApiError('NOT_FOUND', `Billet introuvable (id ${id}).`)
        assertReferences(input)
        tx.update(banknotes).set({ ...input, updatedAt: NOW_ISO }).where(eq(banknotes.id, id)).run()
        applyImages(tx, id, changes)
      })
      return mustGet(id)
    },

    delete(id) {
      // banknote_image rows go away through ON DELETE CASCADE.
      const result = db.delete(banknotes).where(eq(banknotes.id, id)).run()
      if (result.changes === 0) throw new ApiError('NOT_FOUND', `Billet introuvable (id ${id}).`)
    }
  }
}
