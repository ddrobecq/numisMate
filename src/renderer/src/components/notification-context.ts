import { createContext, useContext } from 'react'

export type NotificationSeverity = 'success' | 'info' | 'warning' | 'error'

export type Notify = (message: string, severity?: NotificationSeverity) => void

export const NotificationContext = createContext<Notify | null>(null)

/** Shows a transient message (snackbar). Requires <NotificationProvider> above in the tree. */
export function useNotify(): Notify {
  const notify = useContext(NotificationContext)
  if (!notify) throw new Error('useNotify must be used inside <NotificationProvider>')
  return notify
}
