import { useState, type FormEvent } from 'react'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@mui/material'
import { parseApiError } from '@shared/api'
import {
  hasErrors,
  NAME_MAX_LENGTH,
  sanitizeIsoCodeInput,
  toReferenceInput,
  validateReferenceForm,
  type ReferenceFormValues,
  type ReferenceInput,
  type ReferenceItem
} from './referenceLogic'

export interface ReferenceFormDialogProps {
  open: boolean
  title: string
  isoLength: number
  isoLabel: string
  isoHelper: string
  /** Row being edited, null to create a new one. Read once on mount: remount (key) to reset. */
  initial: ReferenceItem | null
  /** Current rows, for the duplicate check. */
  existing: readonly ReferenceItem[]
  onClose: () => void
  /** Saves the row; a rejection is displayed inside the dialog. */
  onSubmit: (input: ReferenceInput) => Promise<void>
}

type Touched = Record<keyof ReferenceFormValues, boolean>

export default function ReferenceFormDialog({
  open,
  title,
  isoLength,
  isoLabel,
  isoHelper,
  initial,
  existing,
  onClose,
  onSubmit
}: ReferenceFormDialogProps) {
  const [values, setValues] = useState<ReferenceFormValues>({
    name: initial?.name ?? '',
    isoCode: initial?.isoCode ?? ''
  })
  const [touched, setTouched] = useState<Touched>({ name: initial !== null, isoCode: initial !== null })
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const errors = validateReferenceForm(values, { isoLength, existing, editedId: initial?.id ?? null })
  const invalid = hasErrors(errors)
  const nameError = touched.name ? errors.name : undefined
  const isoError = touched.isoCode ? errors.isoCode : undefined

  const change = (field: keyof ReferenceFormValues, value: string) => {
    setValues((v) => ({ ...v, [field]: value }))
    setTouched((t) => ({ ...t, [field]: true }))
    setServerError(null)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setTouched({ name: true, isoCode: true })
    if (invalid || submitting) return
    setSubmitting(true)
    setServerError(null)
    try {
      await onSubmit(toReferenceInput(values))
    } catch (e) {
      setServerError(parseApiError(e).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} fullWidth maxWidth="xs">
      <form noValidate onSubmit={(e) => void handleSubmit(e)}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <TextField
              label="Nom"
              value={values.name}
              onChange={(e) => change('name', e.target.value)}
              required
              autoFocus
              fullWidth
              error={nameError !== undefined}
              helperText={nameError ?? ' '}
              slotProps={{ htmlInput: { maxLength: NAME_MAX_LENGTH + 1 } }}
            />
            <TextField
              label={isoLabel}
              value={values.isoCode}
              onChange={(e) => change('isoCode', sanitizeIsoCodeInput(e.target.value, isoLength))}
              fullWidth
              error={isoError !== undefined}
              helperText={isoError ?? isoHelper}
              slotProps={{ htmlInput: { maxLength: isoLength } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={submitting}>
            Annuler
          </Button>
          <Button type="submit" variant="contained" disabled={submitting || (invalid && (touched.name || touched.isoCode))}>
            Enregistrer
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
