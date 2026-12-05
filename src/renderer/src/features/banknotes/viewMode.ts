export type ViewMode = 'list' | 'gallery'

export const VIEW_MODE_STORAGE_KEY = 'numismate.banknotes.viewMode'

export function loadViewMode(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): ViewMode {
  try {
    return storage?.getItem(VIEW_MODE_STORAGE_KEY) === 'gallery' ? 'gallery' : 'list'
  } catch {
    return 'list'
  }
}

export function saveViewMode(mode: ViewMode, storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem(VIEW_MODE_STORAGE_KEY, mode)
  } catch (e) {
    console.warn('Unable to persist the view mode', e)
  }
}
