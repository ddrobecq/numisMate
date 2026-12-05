import { useCallback, useEffect, useRef } from 'react'

/** Creates object URLs for previews and revokes them on demand and when the component unmounts. */
export function useObjectUrls() {
  const urls = useRef(new Set<string>())

  useEffect(() => {
    const owned = urls.current
    return () => {
      owned.forEach((url) => URL.revokeObjectURL(url))
      owned.clear()
    }
  }, [])

  const create = useCallback((blob: Blob) => {
    const url = URL.createObjectURL(blob)
    urls.current.add(url)
    return url
  }, [])

  const revoke = useCallback((url: string) => {
    if (urls.current.delete(url)) URL.revokeObjectURL(url)
  }, [])

  return { create, revoke }
}
