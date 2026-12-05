import type { Banknote } from '@shared/api'
import { formatNumber } from '../format'

export interface LabelRow {
  label: string
  value: string
  /** Country line, highlighted like a title. */
  emphasis?: boolean
}

export interface LabelNames {
  countryName: string | null
  currencyName: string | null
  currencyIsoCode: string | null
}

/** "130 x 62" (length x width, no unit) as on collection labels; null when both are unknown. */
export function formatLabelDimensions(lengthMm: number | null, widthMm: number | null): string | null {
  if (lengthMm === null && widthMm === null) return null
  const part = (v: number | null) => (v === null ? '?' : formatNumber(v))
  return `${part(lengthMm)} x ${part(widthMm)}`
}

/** Lines printed on a banknote label, in display order; empty values are left out. */
export function buildLabelRows(banknote: Banknote, names: LabelNames): LabelRow[] {
  const currency = names.currencyName
    ? names.currencyIsoCode
      ? `${names.currencyName} (${names.currencyIsoCode})`
      : names.currencyName
    : null
  const rows: (LabelRow | null)[] = [
    names.countryName ? { label: 'Pays d’origine', value: names.countryName, emphasis: true } : null,
    { label: 'Valeur faciale', value: formatNumber(banknote.faceValue) },
    currency ? { label: 'Monnaie', value: currency } : null,
    banknote.issueYear !== null ? { label: 'Date d’émission', value: String(banknote.issueYear) } : null,
    row('Dimension', formatLabelDimensions(banknote.lengthMm, banknote.widthMm)),
    row('Avers', banknote.frontDescription),
    row('Revers', banknote.backDescription)
  ]
  return rows.filter((r): r is LabelRow => r !== null)
}

function row(label: string, value: string | null): LabelRow | null {
  return value && value.trim() !== '' ? { label, value } : null
}
