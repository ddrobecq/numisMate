import { useCallback, useState, type ReactNode } from 'react'
import { Alert, Snackbar } from '@mui/material'
import { NotificationContext, type NotificationSeverity } from './notification-context'

interface Notification {
  key: number
  message: string
  severity: NotificationSeverity
}

export default function NotificationProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<Notification | null>(null)

  const notify = useCallback((message: string, severity: NotificationSeverity = 'success') => {
    setCurrent({ key: Date.now(), message, severity })
  }, [])

  return (
    <NotificationContext.Provider value={notify}>
      {children}
      <Snackbar
        key={current?.key}
        open={current !== null}
        autoHideDuration={current?.severity === 'error' ? 8000 : 4000}
        onClose={(_event, reason) => {
          if (reason !== 'clickaway') setCurrent(null)
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={current?.severity ?? 'info'} variant="filled" onClose={() => setCurrent(null)}>
          {current?.message}
        </Alert>
      </Snackbar>
    </NotificationContext.Provider>
  )
}
