import type { NumisApi } from '@shared/api'

declare global {
  interface Window {
    api: NumisApi
  }
}

export {}
