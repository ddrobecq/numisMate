/** Banknote grading scale (international code -> French label). */
export const CONDITIONS = ['UNC', 'AU', 'XF', 'VF', 'F', 'VG', 'G', 'P'] as const

export type Condition = (typeof CONDITIONS)[number]

export const CONDITION_LABELS: Record<Condition, string> = {
  UNC: 'Neuf (UNC)',
  AU: 'Splendide (AU)',
  XF: 'Superbe (XF)',
  VF: 'Très très beau (VF)',
  F: 'Très beau (F)',
  VG: 'Beau (VG)',
  G: 'Assez beau (G)',
  P: 'Médiocre (P)'
}

export function isCondition(value: unknown): value is Condition {
  return typeof value === 'string' && (CONDITIONS as readonly string[]).includes(value)
}
