import { count, eq } from 'drizzle-orm'
import type { Country, CountryInput } from '@shared/api'
import type { AppDatabase } from '../db/client'
import { banknotes, countries, currencies } from '../db/schema'
import { ApiError } from '../errors'
import { frenchCollator, sameName, trimToNull } from './text'

/** Countries and currencies share the same shape: { id, isoCode, name }. */
type ReferenceRow = Country
type ReferenceInput = CountryInput

export interface ReferenceService {
  list(): ReferenceRow[]
  create(input: ReferenceInput): ReferenceRow
  update(id: number, input: ReferenceInput): ReferenceRow
  delete(id: number): void
}

interface ReferenceConfig {
  table: typeof countries | typeof currencies
  usageColumn: typeof banknotes.countryId | typeof banknotes.currencyId
  isoPattern: RegExp
  messages: {
    nameRequired: string
    invalidIso: string
    duplicateName: (name: string) => string
    duplicateIso: (isoCode: string) => string
    notFound: (id: number) => string
    inUse: (count: number) => string
  }
}

function normalize(input: ReferenceInput, config: ReferenceConfig): ReferenceInput {
  const name = typeof input.name === 'string' ? input.name.trim() : ''
  if (name === '') throw new ApiError('VALIDATION', config.messages.nameRequired)

  const rawIso = typeof input.isoCode === 'string' ? trimToNull(input.isoCode) : null
  const isoCode = rawIso === null ? null : rawIso.toUpperCase()
  if (isoCode !== null && !config.isoPattern.test(isoCode)) {
    throw new ApiError('VALIDATION', config.messages.invalidIso)
  }
  return { name, isoCode }
}

function createReferenceService(db: AppDatabase, config: ReferenceConfig): ReferenceService {
  const { table, messages } = config

  function select(): ReferenceRow[] {
    return db.select({ id: table.id, isoCode: table.isoCode, name: table.name }).from(table).all()
  }

  function findById(id: number): ReferenceRow | undefined {
    return db.select({ id: table.id, isoCode: table.isoCode, name: table.name }).from(table).where(eq(table.id, id)).get()
  }

  function assertUnique(value: ReferenceInput, excludeId?: number): void {
    for (const row of select()) {
      if (row.id === excludeId) continue
      if (sameName(row.name, value.name)) throw new ApiError('VALIDATION', messages.duplicateName(value.name))
      if (value.isoCode !== null && row.isoCode === value.isoCode) {
        throw new ApiError('VALIDATION', messages.duplicateIso(value.isoCode))
      }
    }
  }

  return {
    list() {
      return select().sort((a, b) => frenchCollator.compare(a.name, b.name) || a.id - b.id)
    },

    create(input) {
      const value = normalize(input, config)
      return db.transaction((tx) => {
        assertUnique(value)
        return tx.insert(table).values(value).returning({ id: table.id, isoCode: table.isoCode, name: table.name }).get()
      })
    },

    update(id, input) {
      const value = normalize(input, config)
      return db.transaction((tx) => {
        if (!findById(id)) throw new ApiError('NOT_FOUND', messages.notFound(id))
        assertUnique(value, id)
        const updated = tx
          .update(table)
          .set(value)
          .where(eq(table.id, id))
          .returning({ id: table.id, isoCode: table.isoCode, name: table.name })
          .get()
        if (!updated) throw new ApiError('NOT_FOUND', messages.notFound(id))
        return updated
      })
    },

    delete(id) {
      db.transaction((tx) => {
        if (!findById(id)) throw new ApiError('NOT_FOUND', messages.notFound(id))
        const used = tx.select({ value: count() }).from(banknotes).where(eq(config.usageColumn, id)).get()?.value ?? 0
        if (used > 0) throw new ApiError('IN_USE', messages.inUse(used))
        tx.delete(table).where(eq(table.id, id)).run()
      })
    }
  }
}

export function createCountriesService(db: AppDatabase): ReferenceService {
  return createReferenceService(db, {
    table: countries,
    usageColumn: banknotes.countryId,
    isoPattern: /^[A-Z]{2}$/,
    messages: {
      nameRequired: 'Le nom du pays est obligatoire.',
      invalidIso: 'Le code ISO du pays doit comporter exactement 2 lettres (ex. FR).',
      duplicateName: (name) => `Un pays nommé « ${name} » existe déjà.`,
      duplicateIso: (isoCode) => `Un pays avec le code « ${isoCode} » existe déjà.`,
      notFound: (id) => `Pays introuvable (id ${id}).`,
      inUse: (n) => `Ce pays est utilisé par ${n} billet(s).`
    }
  })
}

export function createCurrenciesService(db: AppDatabase): ReferenceService {
  return createReferenceService(db, {
    table: currencies,
    usageColumn: banknotes.currencyId,
    isoPattern: /^[A-Z]{3}$/,
    messages: {
      nameRequired: 'Le nom de la monnaie est obligatoire.',
      invalidIso: 'Le code ISO de la monnaie doit comporter exactement 3 lettres (ex. EUR).',
      duplicateName: (name) => `Une monnaie nommée « ${name} » existe déjà.`,
      duplicateIso: (isoCode) => `Une monnaie avec le code « ${isoCode} » existe déjà.`,
      notFound: (id) => `Monnaie introuvable (id ${id}).`,
      inUse: (n) => `Cette monnaie est utilisée par ${n} billet(s).`
    }
  })
}
