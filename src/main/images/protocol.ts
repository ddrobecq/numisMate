import { protocol } from 'electron'
import { IMAGE_PROTOCOL } from '@shared/api'
import type { AppDatabase } from '../db/client'

/** Must be called before app 'ready'. */
export function registerImageScheme(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: IMAGE_PROTOCOL, privileges: { standard: true, secure: true, supportFetchAPI: true } }
  ])
}

/**
 * Serves numis-image://banknote/{id}/{front|back}?variant=full|thumb from the banknote_image table.
 * Agent A (backend) implements the lookup; until then every request answers 501.
 */
export function registerImageProtocol(db: AppDatabase): void {
  void db
  protocol.handle(IMAGE_PROTOCOL, () => new Response('Not implemented', { status: 501 }))
}
