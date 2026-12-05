import { useCallback, useEffect, useState } from 'react'
import { parseApiError, type Country, type Currency } from '@shared/api'

export interface ReferenceData<T> {
  items: T[]
  loading: boolean
  /** French message ready to display, null when the last load succeeded. */
  error: string | null
  reload: () => Promise<void>
}

function useList<T>(load: () => Promise<T[]>): ReferenceData<T> {
  const [items, setItems] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // State is only updated in promise callbacks, never synchronously inside the effect.
  const fetchList = useCallback(
    () =>
      load()
        .then(
          (rows) => {
            setItems(rows)
            setError(null)
          },
          (e: unknown) => setError(parseApiError(e).message)
        )
        .finally(() => setLoading(false)),
    [load]
  )

  useEffect(() => {
    void fetchList()
  }, [fetchList])

  const reload = useCallback(async () => {
    setLoading(true)
    await fetchList()
  }, [fetchList])

  return { items, loading, error, reload }
}

const loadCountries = (): Promise<Country[]> => window.api.countries.list()
const loadCurrencies = (): Promise<Currency[]> => window.api.currencies.list()

/** Countries sorted as returned by the main process (by name). */
export function useCountries(): ReferenceData<Country> {
  return useList(loadCountries)
}

/** Currencies sorted as returned by the main process (by name). */
export function useCurrencies(): ReferenceData<Currency> {
  return useList(loadCurrencies)
}
