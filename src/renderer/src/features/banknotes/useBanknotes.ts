import { useCallback, useEffect, useState } from 'react'
import { parseApiError, type Banknote, type BanknoteFilter, type BanknoteSummary } from '@shared/api'

interface Loaded<T> {
  key: string
  data: T
  /** French message ready to display, null on success. */
  error: string | null
}

export interface BanknoteList {
  items: BanknoteSummary[]
  /** True while the current filter (or a reload) has not answered yet; previous items stay visible. */
  loading: boolean
  error: string | null
  reload: () => void
}

/** Loads the banknote list for a filter; stale answers of older filters are ignored. */
export function useBanknotes(filter: BanknoteFilter): BanknoteList {
  const filterKey = JSON.stringify(filter)
  const [token, setToken] = useState(0)
  const requestKey = `${token}:${filterKey}`
  const [result, setResult] = useState<Loaded<BanknoteSummary[]>>({ key: '', data: [], error: null })

  useEffect(() => {
    let active = true
    window.api.banknotes.list(JSON.parse(filterKey) as BanknoteFilter).then(
      (data) => {
        if (active) setResult({ key: requestKey, data, error: null })
      },
      (e: unknown) => {
        if (active) setResult({ key: requestKey, data: [], error: parseApiError(e).message })
      }
    )
    return () => {
      active = false
    }
  }, [filterKey, requestKey])

  const reload = useCallback(() => setToken((t) => t + 1), [])

  return { items: result.data, loading: result.key !== requestKey, error: result.error, reload }
}

export interface BanknoteDetail {
  banknote: Banknote | null
  loading: boolean
  error: string | null
}

/** Loads one full banknote; change `version` to force a refresh. */
export function useBanknote(id: number, version = 0): BanknoteDetail {
  const requestKey = `${id}:${version}`
  const [result, setResult] = useState<Loaded<Banknote | null>>({ key: '', data: null, error: null })

  useEffect(() => {
    let active = true
    window.api.banknotes.get(id).then(
      (data) => {
        if (active) setResult({ key: requestKey, data, error: data ? null : 'Ce billet n’existe plus.' })
      },
      (e: unknown) => {
        if (active) setResult({ key: requestKey, data: null, error: parseApiError(e).message })
      }
    )
    return () => {
      active = false
    }
  }, [id, requestKey])

  const current = result.key === requestKey
  return { banknote: current ? result.data : null, loading: !current, error: current ? result.error : null }
}
