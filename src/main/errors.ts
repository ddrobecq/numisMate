import type { ApiErrorCode } from '@shared/api'

/**
 * Error carrying an API code; its message (French, user-facing) is forwarded to the renderer.
 * Lives outside ipc/register.ts so that services can throw it without importing Electron.
 */
export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string
  ) {
    super(message)
    this.name = 'ApiError'
  }
}
