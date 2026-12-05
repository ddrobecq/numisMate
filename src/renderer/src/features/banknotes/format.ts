import type { BanknoteSummary } from '@shared/api'
import { CONDITION_LABELS, type Condition } from '@shared/condition'

const numberFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })

/** French number formatting with normal spaces (Intl uses narrow no-break spaces). */
export function formatNumber(value: number): string {
  return numberFormat.format(value).replace(/[\u202f\u00a0]/g, ' ')
}

/** "10 000 Francs CFA (XOF)", or "500 Rouble soviétique" when the currency has no ISO code. */
export function formatFaceValue(faceValue: number, currencyName: string, currencyIsoCode: string | null): string {
  const base = `${formatNumber(faceValue)} ${currencyName}`
  return currencyIsoCode ? `${base} (${currencyIsoCode})` : base
}

export function formatSummaryFaceValue(summary: Pick<BanknoteSummary, 'faceValue' | 'currencyName' | 'currencyIsoCode'>): string {
  return formatFaceValue(summary.faceValue, summary.currencyName, summary.currencyIsoCode)
}

/** Length × width, as on catalogue labels: "155 × 77 mm", "155 × ? mm", or null when both are unknown. */
export function formatDimensions(lengthMm: number | null, widthMm: number | null): string | null {
  if (lengthMm === null && widthMm === null) return null
  const part = (v: number | null) => (v === null ? '?' : formatNumber(v))
  return `${part(lengthMm)} × ${part(widthMm)} mm`
}

export function formatCondition(condition: Condition | null): string {
  return condition ? CONDITION_LABELS[condition] : 'Non renseigné'
}

/** "1 billet", "12 billets", "Aucun billet". */
export function formatResultCount(count: number): string {
  if (count === 0) return 'Aucun billet'
  return `${formatNumber(count)} billet${count > 1 ? 's' : ''}`
}
