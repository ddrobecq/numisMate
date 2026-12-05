import { ipcMain, type IpcMainInvokeEvent } from 'electron'
import { formatApiError, IPC_CHANNELS, type IpcChannel } from '@shared/api'
import type { AppDatabase } from '../db/client'

type Handler = (...args: never[]) => unknown

/** Error carrying an API code; its message is forwarded to the renderer. */
export class ApiError extends Error {
  constructor(
    readonly code: Parameters<typeof formatApiError>[0],
    message: string
  ) {
    super(message)
  }
}

function toIpcError(error: unknown): Error {
  if (error instanceof ApiError) return new Error(formatApiError(error.code, error.message))
  console.error('Unexpected IPC error', error)
  const message = error instanceof Error ? error.message : String(error)
  return new Error(formatApiError('INTERNAL', message))
}

function notImplemented(channel: IpcChannel): Handler {
  return () => {
    throw new ApiError('NOT_IMPLEMENTED', `Canal ${channel} non implémenté`)
  }
}

/**
 * Builds the handler of every channel declared in IPC_CHANNELS.
 * Agent A (backend) replaces each notImplemented stub with a call to a service function.
 */
export function buildHandlers(db: AppDatabase): Record<IpcChannel, Handler> {
  void db
  return Object.fromEntries(
    Object.values(IPC_CHANNELS).map((channel) => [channel, notImplemented(channel)])
  ) as Record<IpcChannel, Handler>
}

export function registerIpcHandlers(db: AppDatabase): void {
  for (const [channel, handler] of Object.entries(buildHandlers(db))) {
    ipcMain.handle(channel, async (_event: IpcMainInvokeEvent, ...args: unknown[]) => {
      try {
        return await (handler as (...a: unknown[]) => unknown)(...args)
      } catch (error) {
        throw toIpcError(error)
      }
    })
  }
}
