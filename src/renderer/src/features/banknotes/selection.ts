/** Selection of banknotes for printing: immutable helpers around a Set of ids. */

export type SelectionState = 'none' | 'some' | 'all'

export function toggleSelection(selection: ReadonlySet<number>, id: number): Set<number> {
  const next = new Set(selection)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

/** Selects every visible id, or deselects them all when they are all already selected. */
export function toggleAll(selection: ReadonlySet<number>, visibleIds: readonly number[]): Set<number> {
  const next = new Set(selection)
  if (selectionState(selection, visibleIds) === 'all') visibleIds.forEach((id) => next.delete(id))
  else visibleIds.forEach((id) => next.add(id))
  return next
}

/** State of the "select all" checkbox for the visible ids. */
export function selectionState(selection: ReadonlySet<number>, visibleIds: readonly number[]): SelectionState {
  const selected = visibleIds.filter((id) => selection.has(id)).length
  if (selected === 0) return 'none'
  return selected === visibleIds.length ? 'all' : 'some'
}

export function withoutId(selection: ReadonlySet<number>, id: number): Set<number> {
  const next = new Set(selection)
  next.delete(id)
  return next
}

/** "1 billet sélectionné", "3 billets sélectionnés". */
export function formatSelectionCount(count: number): string {
  return count > 1 ? `${count} billets sélectionnés` : `${count} billet sélectionné`
}
