import { describe, expect, it } from 'vitest'
import { banknoteImageUrl, formatApiError, parseApiError } from './api'

describe('api errors', () => {
  it('round-trips a coded error through an Error message', () => {
    const error = new Error(`Error invoking remote method: Error: ${formatApiError('IN_USE', 'Pays utilisé')}`)
    expect(parseApiError(error)).toEqual({ code: 'IN_USE', message: 'Pays utilisé' })
  })

  it('falls back to INTERNAL for unknown errors', () => {
    expect(parseApiError(new Error('boom'))).toEqual({ code: 'INTERNAL', message: 'boom' })
  })
})

describe('banknoteImageUrl', () => {
  it('builds a protocol URL with variant and version', () => {
    expect(banknoteImageUrl(12, 'back', 'thumb', '2026-01-01')).toBe(
      'numis-image://banknote/12/back?variant=thumb&v=2026-01-01'
    )
  })
})
