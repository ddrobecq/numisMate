import { describe, expect, it } from 'vitest'
import { loadViewMode, saveViewMode, VIEW_MODE_STORAGE_KEY } from './viewMode'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value)
  }
}

describe('view mode persistence', () => {
  it('defaults to list and restores the saved mode', () => {
    const storage = memoryStorage()
    expect(loadViewMode(storage)).toBe('list')
    saveViewMode('gallery', storage)
    expect(storage.getItem(VIEW_MODE_STORAGE_KEY)).toBe('gallery')
    expect(loadViewMode(storage)).toBe('gallery')
  })

  it('ignores unknown values and missing storage', () => {
    const storage = memoryStorage()
    storage.setItem(VIEW_MODE_STORAGE_KEY, 'mosaic')
    expect(loadViewMode(storage)).toBe('list')
    expect(loadViewMode(undefined)).toBe('list')
  })
})
