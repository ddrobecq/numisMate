import { describe, expect, it } from 'vitest'
import { formatSelectionCount, selectionState, toggleAll, toggleSelection, withoutId } from './selection'

describe('selection', () => {
  it('toggles one id without mutating the input', () => {
    const empty = new Set<number>()
    const one = toggleSelection(empty, 3)
    expect([...one]).toEqual([3])
    expect(empty.size).toBe(0)
    expect([...toggleSelection(one, 3)]).toEqual([])
  })

  it('computes the select-all state for visible ids only', () => {
    expect(selectionState(new Set(), [1, 2])).toBe('none')
    expect(selectionState(new Set([1, 9]), [1, 2])).toBe('some')
    expect(selectionState(new Set([1, 2]), [1, 2])).toBe('all')
  })

  it('selects all visible ids, keeps hidden ones, and deselects when all are selected', () => {
    const selected = toggleAll(new Set([9]), [1, 2])
    expect([...selected].sort()).toEqual([1, 2, 9])
    expect([...toggleAll(selected, [1, 2])]).toEqual([9])
  })

  it('removes a deleted id and formats the count', () => {
    expect([...withoutId(new Set([1, 2]), 1)]).toEqual([2])
    expect(formatSelectionCount(1)).toBe('1 billet sélectionné')
    expect(formatSelectionCount(4)).toBe('4 billets sélectionnés')
  })
})
