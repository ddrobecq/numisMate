import { count } from 'drizzle-orm'
import type { AppDatabase } from './client'
import { countries, currencies } from './schema'
import { ISO_COUNTRY_CODES, ISO_CURRENCY_CODES } from './seed-data'

function capitalize(value: string): string {
  return value.charAt(0).toLocaleUpperCase('fr') + value.slice(1)
}

/**
 * Builds unique French names from ISO codes. ICU may give the same label to two codes
 * (e.g. two "dollar zimbabwéen"): duplicates are suffixed with their code.
 */
function buildNamedRows(codes: string[], type: 'region' | 'currency'): { isoCode: string; name: string }[] {
  const names = new Intl.DisplayNames('fr', { type, fallback: 'code' })
  const rows = codes.map((isoCode) => ({ isoCode, name: capitalize(names.of(isoCode) ?? isoCode) }))
  const seen = new Map<string, number>()
  for (const row of rows) seen.set(row.name, (seen.get(row.name) ?? 0) + 1)
  return rows.map((row) => ((seen.get(row.name) ?? 0) > 1 ? { ...row, name: `${row.name} (${row.isoCode})` } : row))
}

export function buildCountrySeed(): { isoCode: string; name: string }[] {
  return buildNamedRows(ISO_COUNTRY_CODES, 'region')
}

export function buildCurrencySeed(): { isoCode: string; name: string }[] {
  return buildNamedRows(ISO_CURRENCY_CODES, 'currency')
}

/** Fills reference tables on first launch only (tables left untouched once they contain data). */
export function seedReferenceData(db: AppDatabase): void {
  db.transaction((tx) => {
    const countryCount = tx.select({ value: count() }).from(countries).get()?.value ?? 0
    if (countryCount === 0) tx.insert(countries).values(buildCountrySeed()).run()

    const currencyCount = tx.select({ value: count() }).from(currencies).get()?.value ?? 0
    if (currencyCount === 0) tx.insert(currencies).values(buildCurrencySeed()).run()
  })
}
